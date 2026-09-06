<?php

namespace App\Modules\Transaction\Services;

use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Models\Category;
use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Events\TransactionCreated;
use App\Modules\Transaction\Events\TransactionUpdated;
use App\Modules\Transaction\Events\TransactionDeleted;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class TransactionService
{
    /**
     * Get paginated transactions with filters.
     */
    public function getPaginated(int $perPage = 20, array $filters = []): LengthAwarePaginator
    {
        $query = Transaction::with(['account', 'toAccount', 'category'])
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc');

        if (isset($filters['type'])) {
            $query->ofType($filters['type']);
        }

        if (isset($filters['account_id'])) {
            $query->forAccount($filters['account_id']);
        }

        if (isset($filters['category_id'])) {
            $query->forCategory($filters['category_id']);
        }

        if (!empty($filters['date_from'])) {
            $query->where('transaction_date', '>=', $filters['date_from']);
        }

        if (!empty($filters['date_to'])) {
            $query->where('transaction_date', '<=', $filters['date_to']);
        }

        if (isset($filters['search']) && !empty($filters['search'])) {
            $driver = DB::connection()->getDriverName();
            $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';

            $query->where(function ($q) use ($filters, $likeOp) {
                $q->where('description', $likeOp, '%' . $filters['search'] . '%')
                  ->orWhere('payee', $likeOp, '%' . $filters['search'] . '%')
                  ->orWhere('reference', $likeOp, '%' . $filters['search'] . '%');
            });
        }

        if (isset($filters['min_amount'])) {
            $query->where('amount', '>=', $filters['min_amount']);
        }

        if (isset($filters['max_amount'])) {
            $query->where('amount', '<=', $filters['max_amount']);
        }

        if (isset($filters['is_recurring']) && $filters['is_recurring'] !== '') {
            $query->where('is_recurring', filter_var($filters['is_recurring'], FILTER_VALIDATE_BOOLEAN));
        }

        return $query->paginate($perPage);
    }

    /**
     * Get transaction summary for KPIs and tab counts.
     */
    public function getTransactionSummary(array $filters = []): array
    {
        $hasCustomDate = !empty($filters['date_from']) || !empty($filters['date_to']);

        // Base query for cashflow totals
        $baseQuery = Transaction::query();

        if (isset($filters['account_id']) && !empty($filters['account_id'])) {
            $baseQuery->forAccount($filters['account_id']);
        }
        if (isset($filters['category_id']) && !empty($filters['category_id'])) {
            $baseQuery->forCategory($filters['category_id']);
        }
        if (!empty($filters['date_from'])) {
            $baseQuery->where('transaction_date', '>=', $filters['date_from']);
        }
        if (!empty($filters['date_to'])) {
            $baseQuery->where('transaction_date', '<=', $filters['date_to']);
        }
        if (!$hasCustomDate) {
            // Default cashflow metrics to current month if no custom date filter is set
            $baseQuery->whereYear('transaction_date', now()->year)
                      ->whereMonth('transaction_date', now()->month);
        }

        $typeTotals = (clone $baseQuery)
            ->selectRaw('type, SUM(amount) as total')
            ->groupBy('type')
            ->pluck('total', 'type')
            ->toArray();

        $inflow = (float) ($typeTotals['credit'] ?? 0);
        $outflow = (float) ($typeTotals['debit'] ?? 0);
        $net = $inflow - $outflow;

        // Base query for tab counts
        $countQuery = Transaction::query();
        if (isset($filters['account_id']) && !empty($filters['account_id'])) {
            $countQuery->forAccount($filters['account_id']);
        }
        if (isset($filters['category_id']) && !empty($filters['category_id'])) {
            $countQuery->forCategory($filters['category_id']);
        }
        if (!empty($filters['date_from'])) {
            $countQuery->where('transaction_date', '>=', $filters['date_from']);
        }
        if (!empty($filters['date_to'])) {
            $countQuery->where('transaction_date', '<=', $filters['date_to']);
        }

        $countsByType = (clone $countQuery)
            ->selectRaw('type, COUNT(*) as count')
            ->groupBy('type')
            ->pluck('count', 'type')
            ->toArray();

        $recurringCount = (clone $countQuery)
            ->where('is_recurring', true)
            ->count();

        $totalCount = (clone $countQuery)->count();

        return [
            'inflow' => $inflow,
            'outflow' => $outflow,
            'net' => $net,
            'total_count' => $totalCount,
            'period_label' => $hasCustomDate ? 'Filtered' : now()->format('M Y'),
            'counts' => [
                'all' => $totalCount,
                'debit' => (int) ($countsByType['debit'] ?? 0),
                'credit' => (int) ($countsByType['credit'] ?? 0),
                'transfer' => (int) ($countsByType['transfer'] ?? 0),
                'recurring' => $recurringCount,
            ],
        ];
    }

    /**
     * Create a new transaction and update account balance.
     */
    public function create(array $data): Transaction
    {
        return DB::transaction(function () use ($data) {
            // Owner is never mass-assigned: web callers rely on the
            // BelongsToUser trait, queue callers pass the explicit owner.
            $ownerId = $data['user_id'] ?? auth()->id();
            unset($data['user_id'], $data['debt_id']);

            $transaction = new Transaction($data);
            $transaction->user_id = $ownerId;
            $transaction->save();

            // Update account balance
            $this->updateAccountBalance($transaction);

            // Fire event
            event(new TransactionCreated($transaction));

            return $transaction->load(['account', 'category']);
        });
    }

    /**
     * Update an existing transaction.
     */
    public function update(Transaction $transaction, array $data): Transaction
    {
        // Debt-linked rows are owned by DebtService; normal edits would
        // desync debts.current_balance (account refunded, debt not restored).
        abort_if($transaction->debt_id !== null, 422, 'Debt-linked transactions must be managed via Debts.');
        unset($data['debt_id']);

        return DB::transaction(function () use ($transaction, $data) {
            // Lock the row first: two concurrent edits must serialize or the
            // reverse/apply pair double-counts.
            $transaction = Transaction::whereKey($transaction->getKey())->lockForUpdate()->firstOrFail();
            // Reverse the old transaction's effect on balance
            $this->reverseAccountBalance($transaction);

            // Update the transaction
            $transaction->update($data);
            $transaction->refresh();

            // Apply the new transaction's effect on balance
            $this->updateAccountBalance($transaction);

            // Fire event
            event(new TransactionUpdated($transaction));

            return $transaction->load(['account', 'category']);
        });
    }

    /**
     * Delete a transaction and reverse its balance effect.
     */
    public function delete(Transaction $transaction): bool
    {
        abort_if($transaction->debt_id !== null, 422, 'Debt-linked transactions must be managed via Debts.');

        return DB::transaction(function () use ($transaction) {
            $transaction = Transaction::whereKey($transaction->getKey())->lockForUpdate()->firstOrFail();
            // Reverse the balance
            $this->reverseAccountBalance($transaction);

            // Fire event before deletion
            event(new TransactionDeleted($transaction));

            return $transaction->delete();
        });
    }

    /**
     * Get recent transactions.
     */
    public function getRecent(int $limit = 10): Collection
    {
        return Transaction::with(['account', 'category'])
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    /**
     * Get monthly income and expense totals.
     */
    public function getMonthlyTotals(?int $year = null, ?int $month = null): array
    {
        $year = $year ?? now()->year;
        $month = $month ?? now()->month;

        $totals = Transaction::selectRaw("
                type,
                SUM(amount) as total
            ")
            ->whereYear('transaction_date', $year)
            ->whereMonth('transaction_date', $month)
            ->groupBy('type')
            ->pluck('total', 'type')
            ->toArray();

        return [
            'income' => (float) ($totals['credit'] ?? 0),
            'expense' => (float) ($totals['debit'] ?? 0),
            'net' => (float) (($totals['credit'] ?? 0) - ($totals['debit'] ?? 0)),
        ];
    }

    /**
     * Get spending by category for a given period.
     */
    public function getCategoryBreakdown(?string $from = null, ?string $to = null): Collection
    {
        $from = $from ?? now()->startOfMonth()->toDateString();
        $to = $to ?? now()->endOfMonth()->toDateString();

        return Transaction::with('category')
            ->select('category_id')
            ->selectRaw('SUM(amount) as total')
            ->where('type', 'debit')
            ->whereBetween('transaction_date', [$from, $to])
            ->groupBy('category_id')
            ->orderByDesc('total')
            ->get()
            ->map(function ($item) {
                return [
                    'category_id' => $item->category_id,
                    'category_name' => $item->category?->name ?? 'Uncategorized',
                    'category_color' => $item->category?->color ?? '#6B7280',
                    'total' => (float) $item->total,
                ];
            });
    }

    /**
     * Get monthly trend data for charts, zero-filled for empty months.
     * Explicit $from/$to (YYYY-MM-DD) win; otherwise last $months calendar months.
     */
    public function getMonthlyTrend(int $months = 6, ?string $from = null, ?string $to = null): Collection
    {
        if ($from && $to) {
            $startDate = \Illuminate\Support\Carbon::parse($from)->startOfMonth();
            $endDate = \Illuminate\Support\Carbon::parse($to)->endOfMonth();
        } else {
            $endDate = now()->endOfMonth();
            $startDate = now()->subMonths($months - 1)->startOfMonth();
        }

        $driver = DB::connection()->getDriverName();
        $monthExpr = match ($driver) {
            'pgsql' => "TO_CHAR(transaction_date, 'YYYY-MM')",
            'sqlite' => "strftime('%Y-%m', transaction_date)",
            default => "DATE_FORMAT(transaction_date, '%Y-%m')",
        };

        $byMonth = Transaction::selectRaw("
                {$monthExpr} as month,
                type,
                SUM(amount) as total
            ")
            ->where('transaction_date', '>=', $startDate)
            ->where('transaction_date', '<=', $endDate)
            ->groupBy('month', 'type')
            ->orderBy('month')
            ->get()
            ->groupBy('month')
            ->map(function ($group, $month) {
                $income = $group->where('type', 'credit')->sum('total');
                $expense = $group->where('type', 'debit')->sum('total');
                return [
                    'month' => $month,
                    'income' => (float) $income,
                    'expense' => (float) $expense,
                    'net' => (float) ($income - $expense),
                ];
            });

        // Zero-fill months with no transactions so the x-axis never compresses.
        $cursor = $startDate->copy()->startOfMonth();
        $filled = collect();
        while ($cursor->lte($endDate)) {
            $key = $cursor->format('Y-m');
            $filled->push($byMonth->get($key, [
                'month' => $key,
                'income' => 0.0,
                'expense' => 0.0,
                'net' => 0.0,
            ]));
            $cursor->addMonth();
        }

        return $filled->values();
    }

    /**
     * Fetch the transaction owner's account with a write lock.
     * Scoped to the owner (never global-scope-bypassed) so a forged
     * account_id can only ever resolve within the actor's own ledger.
     */
    private function lockedAccount(string $accountId, string $userId): ?Account
    {
        return Account::where('user_id', $userId)
            ->whereKey($accountId)
            ->lockForUpdate()
            ->first();
    }

    /**
     * Update account balance after a transaction.
     */
    private function updateAccountBalance(Transaction $transaction): void
    {
        $account = $this->lockedAccount($transaction->account_id, $transaction->user_id);

        if ($account) {
            if ($transaction->type === 'credit') {
                $account->increment('balance', $transaction->amount);
            } else {
                // Both debit and transfer decrement the source account
                $account->decrement('balance', $transaction->amount);
            }
        }

        // If it's a transfer, increment the destination account
        if ($transaction->type === 'transfer' && $transaction->to_account_id) {
            $toAccount = $this->lockedAccount($transaction->to_account_id, $transaction->user_id);
            if ($toAccount) {
                $toAccount->increment('balance', $transaction->amount);
            }
        }
    }

    /**
     * Reverse a transaction's effect on account balance.
     */
    private function reverseAccountBalance(Transaction $transaction): void
    {
        $account = $this->lockedAccount($transaction->account_id, $transaction->user_id);

        if ($account) {
            if ($transaction->type === 'credit') {
                $account->decrement('balance', $transaction->amount);
            } else {
                // Both debit and transfer increment the source account back
                $account->increment('balance', $transaction->amount);
            }
        }

        // If it's a transfer, decrement the destination account back
        if ($transaction->type === 'transfer' && $transaction->to_account_id) {
            $toAccount = $this->lockedAccount($transaction->to_account_id, $transaction->user_id);
            if ($toAccount) {
                $toAccount->decrement('balance', $transaction->amount);
            }
        }
    }
}
