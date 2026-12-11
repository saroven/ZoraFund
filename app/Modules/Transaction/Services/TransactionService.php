<?php

namespace App\Modules\Transaction\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Events\TransactionCreated;
use App\Modules\Transaction\Events\TransactionDeleted;
use App\Modules\Transaction\Events\TransactionUpdated;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Services\LedgerService;
use Illuminate\Http\UploadedFile;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class TransactionService
{
    public function __construct(
        private LedgerService $ledgerService
    ) {}

    /**
     * Get paginated transactions with filters.
     *
     * NOTE: dates are stored as datetime strings on SQLite (e.g. "2026-09-27 00:00:00")
     * even though the column type is `date`. A plain `where('transaction_date', '<=', '2026-09-27')`
     * is therefore FALSE for same-day rows (string compare). Always use whereDate()
     * so the upper bound stays inclusive.
     */
    public function getPaginated(int $perPage = 20, array $filters = [], mixed $userId = null): LengthAwarePaginator
    {
        $query = Transaction::with(['account', 'toAccount', 'category'])
            ->when($userId !== null, fn ($q) => $q->where('transactions.user_id', $userId))
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc');

        $this->applyListFilters($query, $filters);

        return $query->paginate($perPage);
    }

    /**
     * Shared filter set for the list, export, and summary total_count.
     */
    private function applyListFilters($query, array $filters): void
    {
        if (isset($filters['type'])) {
            $query->ofType($filters['type']);
        }

        if (isset($filters['account_id'])) {
            $query->forAccount($filters['account_id']);
        }

        if (isset($filters['category_id'])) {
            $query->forCategory($filters['category_id']);
        }

        $this->applyTransactionDateFilters($query, $filters);

        if (isset($filters['search']) && ! empty($filters['search'])) {
            $driver = DB::connection()->getDriverName();
            $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';

            $query->where(function ($q) use ($filters, $likeOp) {
                $q->where('description', $likeOp, '%'.$filters['search'].'%')
                    ->orWhere('payee', $likeOp, '%'.$filters['search'].'%')
                    ->orWhere('reference', $likeOp, '%'.$filters['search'].'%')
                    ->orWhere('notes', $likeOp, '%'.$filters['search'].'%')
                    ->orWhereHas('category', fn ($cq) => $cq->where('name', $likeOp, '%'.$filters['search'].'%'));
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

        $this->applyTagFilters($query, $filters);
    }

    /**
     * Build the streaming export query honoring list filters.
     */
    public function buildExportQuery(array $filters = [], mixed $userId = null)
    {
        $query = Transaction::with(['account', 'toAccount', 'category'])
            ->when($userId !== null, fn ($q) => $q->where('transactions.user_id', $userId))
            ->orderBy('transaction_date', 'desc')
            ->orderBy('id');

        $this->applyListFilters($query, $filters);

        return $query;
    }

    /**
     * Canonicalize tags: lowercase, trim, drop empties, dedupe, cap 20.
     * Accepts array or comma-separated string (mobile/web form variance).
     * "0" is a valid tag; only truly empty strings are discarded.
     */
    public static function normalizeTags(mixed $tags): array
    {
        $arr = is_string($tags) ? explode(',', $tags) : (is_array($tags) ? $tags : []);

        return collect($arr)
            ->map(fn ($t) => mb_strtolower(trim((string) $t)))
            ->filter(fn ($t) => $t !== '')
            ->unique()
            ->take(20)
            ->values()
            ->toArray();
    }

    /**
     * Apply tag clauses (single + multi AND) to any transaction query.
     */
    private function applyTagFilters($query, array $filters): void
    {
        if (isset($filters['tag']) && trim((string) $filters['tag']) !== '') {
            $query->whereJsonContains('tags', mb_strtolower(trim((string) $filters['tag'])));
        }

        if (! empty($filters['tags']) && is_array($filters['tags'])) {
            foreach (self::normalizeTags($filters['tags']) as $tag) {
                $query->whereJsonContains('tags', $tag);
            }
        }
    }

    /**
     * Apply inclusive date bounds as a sargable half-open range.
     *
     * Dates may be stored with a time component on SQLite (e.g. "2026-09-27 00:00:00")
     * even though the column type is `date`, so a plain `<= $dateTo` excludes same-day
     * rows. The half-open form `>= $from AND < ($to + 1 day)` stays correct for both
     * DATE-only and DATETIME storage, on every driver, while keeping the plain-column
     * comparison so the (user_id, transaction_date) indexes remain usable.
     * (whereDate() would fix correctness but wraps the column in date(), defeating the index.)
     */
    private function applyTransactionDateFilters($query, array $filters): void
    {
        if (! empty($filters['date_from'])) {
            try {
                $from = Carbon::parse($filters['date_from'])->toDateString();
            } catch (\Throwable) {
                $from = $filters['date_from'];
            }
            $query->where('transaction_date', '>=', $from);
        }

        if (! empty($filters['date_to'])) {
            try {
                // Exclusive upper bound: start of the day AFTER date_to.
                $toExclusive = Carbon::parse($filters['date_to'])->addDay()->toDateString();
            } catch (\Throwable) {
                $toExclusive = $filters['date_to'];
            }
            $query->where('transaction_date', '<', $toExclusive);
        }
    }

    /**
     * Get distinct tags used by the user, sorted alphabetically.
     */
    public function getAllTags(mixed $userId = null): array
    {
        return Transaction::when($userId !== null,
            fn ($q) => $q->where('transactions.user_id', $userId))
            ->whereNotNull('tags')
            ->pluck('tags')
            ->flatten()
            ->map(fn ($t) => mb_strtolower(trim((string) $t)))
            ->filter(fn ($t) => $t !== '')
            ->unique()
            ->sort()
            ->values()
            ->toArray();
    }

    /**
     * Get transaction summary for KPIs and tab counts.
     */
    public function getTransactionSummary(array $filters = [], mixed $userId = null): array
    {
        $hasCustomDate = ! empty($filters['date_from']) || ! empty($filters['date_to']);

        // Base query for cashflow totals
        $baseQuery = Transaction::query()
            ->when($userId !== null, fn ($q) => $q->where('transactions.user_id', $userId));

        if (isset($filters['account_id']) && ! empty($filters['account_id'])) {
            $baseQuery->forAccount($filters['account_id']);
        }
        if (isset($filters['category_id']) && ! empty($filters['category_id'])) {
            $baseQuery->forCategory($filters['category_id']);
        }
        $this->applyTransactionDateFilters($baseQuery, $filters);
        $this->applyTagFilters($baseQuery, $filters);
        if (! $hasCustomDate) {
            // Default cashflow metrics to current month if no custom date filter is set
            $baseQuery->whereYear('transaction_date', now()->year)
                ->whereMonth('transaction_date', now()->month);
        }

        $typeTotals = (clone $baseQuery)
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where(fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false))
            ->selectRaw('type, SUM(amount) as total')
            ->groupBy('type')
            ->pluck('total', 'type')
            ->toArray();

        $inflow = (float) ($typeTotals['credit'] ?? 0);
        $outflow = (float) ($typeTotals['debit'] ?? 0);
        $net = $inflow - $outflow;

        // Base query for tab counts — must match baseQuery's date scope so the
        // INCOME/EXPENSES/TRANSFERS counts align with the inflow/outflow totals.
        $countQuery = Transaction::query()
            ->when($userId !== null, fn ($q) => $q->where('transactions.user_id', $userId));
        if (isset($filters['account_id']) && ! empty($filters['account_id'])) {
            $countQuery->forAccount($filters['account_id']);
        }
        if (isset($filters['category_id']) && ! empty($filters['category_id'])) {
            $countQuery->forCategory($filters['category_id']);
        }
        $this->applyTransactionDateFilters($countQuery, $filters);
        $this->applyTagFilters($countQuery, $filters);
        if (! $hasCustomDate) {
            // Mirror the same current-month scope used in $baseQuery so tab counts
            // match the inflow/outflow totals shown above them.
            $countQuery->whereYear('transaction_date', now()->year)
                ->whereMonth('transaction_date', now()->month);
        }

        $countsByType = (clone $countQuery)
            ->selectRaw('type, COUNT(*) as count')
            ->groupBy('type')
            ->pluck('count', 'type')
            ->toArray();

        $recurringCount = (clone $countQuery)
            ->where('is_recurring', true)
            ->count();

        // Must match the paginated list's filters exactly (unlike $countQuery above).
        $totalCountQuery = Transaction::query()
            ->when($userId !== null, fn ($q) => $q->where('transactions.user_id', $userId));
        $this->applyListFilters($totalCountQuery, $filters);
        $totalCount = $totalCountQuery->count();

        return [
            'inflow' => $inflow,
            'outflow' => $outflow,
            'net' => $net,
            // BC aliases for mobile clients / OpenAPI docs that expect these keys.
            'total_income' => $inflow,
            'total_expenses' => $outflow,
            'net_savings' => $net,
            'savings_rate' => $inflow > 0 ? round(($net / $inflow) * 100, 2) : 0.0,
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
            $feeAmount = isset($data['fee_amount']) ? (float) $data['fee_amount'] : 0.0;
            unset($data['user_id'], $data['debt_id'], $data['lending_id'], $data['receipt'], $data['fee_amount']);

            if (array_key_exists('tags', $data)) {
                $data['tags'] = self::normalizeTags($data['tags']);
            }

            $transaction = new Transaction($data);
            $transaction->user_id = $ownerId;
            $transaction->save();

            // Update account balance
            $this->ledgerService->applyTransaction($transaction);

            // If it is a transfer with a fee, create and apply the companion fee transaction atomically
            if ($transaction->type === 'transfer' && $feeAmount > 0) {
                $feeTx = new Transaction([
                    'account_id' => $transaction->account_id,
                    'type' => 'debit',
                    'amount' => $feeAmount,
                    'description' => 'Transfer Fee: '.($transaction->description ?: 'Internal Transfer'),
                    'transaction_date' => $transaction->transaction_date,
                    'metadata' => [
                        'transfer_id' => $transaction->id,
                        'is_fee' => true,
                    ],
                ]);
                $feeTx->user_id = $ownerId;
                $feeTx->save();

                $this->ledgerService->applyTransaction($feeTx);
                event(new TransactionCreated($feeTx));
            }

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
        abort_if($transaction->lending_id !== null, 422, 'Loan-linked transactions must be managed via Loans Given.');
        abort_if(! empty($transaction->metadata['is_allocation']), 422, 'Goal allocation transactions cannot be edited directly.');

        $hasFeeAmount = array_key_exists('fee_amount', $data);
        $feeAmount = $hasFeeAmount && $data['fee_amount'] !== null ? (float) $data['fee_amount'] : null;
        unset($data['debt_id'], $data['lending_id'], $data['receipt'], $data['fee_amount']);

        if (array_key_exists('tags', $data)) {
            $data['tags'] = self::normalizeTags($data['tags']);
        }

        return DB::transaction(function () use ($transaction, $data, $hasFeeAmount, $feeAmount) {
            // Lock the row first: two concurrent edits must serialize or the
            // reverse/apply pair double-counts.
            $transaction = Transaction::whereKey($transaction->getKey())->lockForUpdate()->firstOrFail();
            abort_if(! empty($transaction->metadata['is_allocation']), 422, 'Goal allocation transactions cannot be edited directly.');

            // Companion fee reverses together with the main transaction.
            $feeTx = Transaction::where('user_id', $transaction->user_id)
                ->where('metadata->transfer_id', $transaction->id)
                ->where('metadata->is_fee', true)
                ->lockForUpdate()
                ->first();

            if ($feeTx) {
                $this->ledgerService->reverseTransaction($feeTx);
            }

            // Reverse the old transaction's effect on balance
            $this->ledgerService->reverseTransaction($transaction);

            // Update the transaction
            $transaction->update($data);
            $transaction->refresh();

            // Apply the new transaction's effect on balance
            $this->ledgerService->applyTransaction($transaction);

            if ($feeTx) {
                if ($transaction->type !== 'transfer' || ($hasFeeAmount && ($feeAmount ?? 0.0) <= 0)) {
                    event(new TransactionDeleted($feeTx));
                    $feeTx->delete();
                } else {
                    $feeTx->update([
                        'account_id' => $transaction->account_id,
                        'amount' => ($hasFeeAmount && $feeAmount !== null) ? $feeAmount : $feeTx->amount,
                        'description' => 'Transfer Fee: '.($transaction->description ?: 'Internal Transfer'),
                        'transaction_date' => $transaction->transaction_date,
                    ]);
                    $feeTx->refresh();
                    $this->ledgerService->applyTransaction($feeTx);
                    event(new TransactionUpdated($feeTx));
                }
            } elseif ($transaction->type === 'transfer' && ($feeAmount ?? 0.0) > 0) {
                $newFeeTx = new Transaction([
                    'account_id' => $transaction->account_id,
                    'type' => 'debit',
                    'amount' => $feeAmount,
                    'description' => 'Transfer Fee: '.($transaction->description ?: 'Internal Transfer'),
                    'transaction_date' => $transaction->transaction_date,
                    'metadata' => [
                        'transfer_id' => $transaction->id,
                        'is_fee' => true,
                    ],
                ]);
                $newFeeTx->user_id = $transaction->user_id;
                $newFeeTx->save();

                $this->ledgerService->applyTransaction($newFeeTx);
                event(new TransactionCreated($newFeeTx));
            }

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
        abort_if($transaction->lending_id !== null, 422, 'Loan-linked transactions must be managed via Loans Given.');
        abort_if(! empty($transaction->metadata['is_allocation']), 422, 'Goal allocation transactions cannot be deleted directly.');

        return DB::transaction(function () use ($transaction) {
            $transaction = Transaction::whereKey($transaction->getKey())->lockForUpdate()->firstOrFail();
            abort_if(! empty($transaction->metadata['is_allocation']), 422, 'Goal allocation transactions cannot be deleted directly.');

            $feeTx = Transaction::where('user_id', $transaction->user_id)
                ->where('metadata->transfer_id', $transaction->id)
                ->where('metadata->is_fee', true)
                ->lockForUpdate()
                ->first();

            if ($feeTx) {
                $this->ledgerService->reverseTransaction($feeTx);
                event(new TransactionDeleted($feeTx));
                $feeTx->delete();
            }

            // Reverse the balance
            $this->ledgerService->reverseTransaction($transaction);

            // Fire event before deletion
            event(new TransactionDeleted($transaction));

            return $transaction->delete();
        });
    }

    /**
     * Get recent transactions.
     */
    public function getRecent(int $limit = 10, mixed $userId = null): Collection
    {
        return Transaction::with(['account', 'category'])
            ->when($userId !== null, fn ($q) => $q->where('user_id', $userId))
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    /**
     * Get income and expense totals for a calendar month or an explicit trailing/custom range.
     */
    public function getMonthlyTotals(?int $year = null, ?int $month = null, mixed $userId = null, ?string $from = null, ?string $to = null): array
    {
        $query = Transaction::selectRaw('
                type,
                SUM(amount) as total
            ')
            ->when($userId !== null, fn ($q) => $q->where('user_id', $userId))
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where(fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false));

        if ($from && $to) {
            $query->where('transaction_date', '>=', Carbon::parse($from)->toDateString())
                ->where('transaction_date', '<', Carbon::parse($to)->addDay()->toDateString());
        } else {
            $year = $year ?? now()->year;
            $month = $month ?? now()->month;
            $query->whereYear('transaction_date', $year)
                ->whereMonth('transaction_date', $month);
        }

        $totals = $query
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
     *
     * SINGLE SOURCE OF TRUTH for the category breakdown shape consumed by
     * the web dashboard, the reports page, and the mobile dashboard API.
     * Every row is guaranteed to have:
     *   - category_id: string|null (null = uncategorized / deleted category)
     *   - category_name: non-empty string ('Uncategorized' fallback)
     *   - category_color: hex color string ('#6B7280' fallback)
     *   - total: float (>= 0), rows sorted desc by total
     *
     * Callers must pass rows through untouched — no renaming, no fallbacks.
     */
    public function getCategoryBreakdown(?string $from = null, ?string $to = null, mixed $userId = null): Collection
    {
        $from = $from ?? now()->startOfMonth()->toDateString();
        $to = $to ?? now()->endOfMonth()->toDateString();

        // Aggregate first (no eager loads on a GROUP BY query), then resolve
        // category names/colors in one bulk lookup. This avoids hydrating
        // partial Transaction models and keeps deleted-category rows visible
        // as "Uncategorized" instead of dropping them or N+1 loading them.
        $totals = Transaction::query()
            ->select('category_id')
            ->selectRaw('SUM(amount) as total')
            ->when($userId !== null, fn ($q) => $q->where('user_id', $userId))
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where(fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false))
            ->where('transaction_date', '>=', Carbon::parse($from)->toDateString())
            ->where('transaction_date', '<', Carbon::parse($to)->addDay()->toDateString())
            ->groupBy('category_id')
            ->orderByDesc('total')
            ->get();

        if ($totals->isEmpty()) {
            return collect();
        }

        $effectiveUserId = $userId ?? auth()->id();

        $categories = collect();
        $ids = $totals->pluck('category_id')->filter()->unique()->values();
        if ($ids->isNotEmpty() && $effectiveUserId) {
            $categories = Category::userCategories((string) $effectiveUserId)
                ->whereIn('id', $ids->all())
                ->get(['id', 'name', 'color'])
                ->keyBy('id');
        }

        return $totals->map(function ($row) use ($categories) {
            $category = $row->category_id ? $categories->get($row->category_id) : null;

            $name = trim((string) ($category?->name ?? ''));
            $color = $category?->color;

            return [
                'category_id' => $row->category_id,
                'category_name' => $name !== '' ? $name : 'Uncategorized',
                'category_color' => is_string($color) && preg_match('/^#[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/', $color)
                    ? $color
                    : '#6B7280',
                'total' => (float) $row->total,
            ];
        })->values();
    }

    /**
     * Get monthly trend data for charts, zero-filled for empty months.
     * Explicit $from/$to (YYYY-MM-DD) win; otherwise last $months calendar months.
     */
    public function getMonthlyTrend(int $months = 6, ?string $from = null, ?string $to = null, mixed $userId = null): Collection
    {
        if ($from && $to) {
            $startDate = Carbon::parse($from)->startOfMonth();
            $endDate = Carbon::parse($to)->endOfMonth();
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
            ->when($userId !== null, fn ($q) => $q->where('user_id', $userId))
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where(fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false))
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
     * Upload and attach a receipt file to a transaction.
     */
    public function attachReceipt(Transaction $transaction, UploadedFile $file, string $userId): Transaction
    {
        $metadata = $transaction->metadata ?? [];

        // Clean up previous receipt if exists
        if (! empty($metadata['receipt_path']) && Storage::disk('public')->exists($metadata['receipt_path'])) {
            Storage::disk('public')->delete($metadata['receipt_path']);
        }

        $path = $file->store("receipts/{$userId}", 'public');

        $metadata['receipt_path'] = $path;
        $metadata['receipt_url'] = Storage::disk('public')->url($path);
        $metadata['receipt_mime'] = $file->getClientMimeType();
        $metadata['receipt_size'] = $file->getSize();
        $metadata['receipt_uploaded_at'] = now()->toISOString();

        $transaction->metadata = $metadata;
        $transaction->save();

        return $transaction;
    }

    /**
     * Detach and delete a receipt file from a transaction.
     */
    public function detachReceipt(Transaction $transaction): Transaction
    {
        $metadata = $transaction->metadata ?? [];

        if (! empty($metadata['receipt_path']) && Storage::disk('public')->exists($metadata['receipt_path'])) {
            Storage::disk('public')->delete($metadata['receipt_path']);
        }

        unset(
            $metadata['receipt_path'],
            $metadata['receipt_url'],
            $metadata['receipt_mime'],
            $metadata['receipt_size'],
            $metadata['receipt_uploaded_at']
        );

        $transaction->metadata = $metadata;
        $transaction->save();

        return $transaction;
    }
}
