<?php

namespace App\Modules\Account\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Account\Models\AccountReconciliation;
use App\Modules\Debt\Models\Debt;
use App\Modules\Lending\Models\Lending;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Transaction\Models\Transaction;
use App\Services\LedgerService;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class AccountService
{
    public function __construct(
        private ?LedgerService $ledgerService = null
    ) {
        $this->ledgerService = $this->ledgerService ?? app(LedgerService::class);
    }

    /**
     * Get all accounts for the authenticated user.
     */
    public function getAll(array $filters = []): Collection
    {
        $query = Account::query()->orderBy('created_at', 'desc');

        if (isset($filters['type'])) {
            $query->ofType($filters['type']);
        }

        if (isset($filters['is_active'])) {
            $query->where('is_active', $filters['is_active']);
        }

        return $query->get();
    }

    /**
     * Get soft-deleted accounts for the authenticated user.
     */
    public function getTrashed(): Collection
    {
        return Account::onlyTrashed()->orderBy('deleted_at', 'desc')->get();
    }

    /**
     * Get paginated accounts.
     */
    public function getPaginated(int $perPage = 15, array $filters = []): LengthAwarePaginator
    {
        $query = Account::query()->orderBy('created_at', 'desc');

        if (isset($filters['type'])) {
            $query->ofType($filters['type']);
        }

        if (isset($filters['search']) && ! empty($filters['search'])) {
            $driver = DB::connection()->getDriverName();
            $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';
            $query->where('name', $likeOp, '%'.$filters['search'].'%');
        }

        return $query->paginate($perPage);
    }

    /**
     * Create a new account.
     */
    public function create(array $data): Account
    {
        $data['balance'] = $data['initial_balance'] ?? 0;

        return Account::create($data);
    }

    /**
     * Update an existing account.
     */
    public function update(Account $account, array $data): Account
    {
        $account->update($data);

        return $account->fresh();
    }

    /** Soft-delete and pause linked active recurring rules. */
    public function delete(Account $account): bool
    {
        return DB::transaction(function () use ($account) {
            RecurringTransaction::where(function ($q) use ($account) {
                $q->where('account_id', $account->id)
                    ->orWhere('to_account_id', $account->id);
            })->where('status', 'active')->update(['status' => 'paused']);

            return (bool) $account->delete();
        });
    }

    /**
     * Restore a soft-deleted account.
     */
    public function restore(Account $account): bool
    {
        return (bool) $account->restore();
    }

    /** Admin-only hard purge: clear references, then force-delete. */
    public function purge(Account $account): bool
    {
        return DB::transaction(function () use ($account) {
            Transaction::withTrashed()
                ->where('to_account_id', $account->id)
                ->update(['to_account_id' => null]);

            // account_id is NOT NULL: force-delete its transactions.
            Transaction::withTrashed()
                ->where('account_id', $account->id)
                ->forceDelete();

            RecurringTransaction::withTrashed()
                ->where('account_id', $account->id)
                ->update(['status' => 'paused', 'account_id' => null]);
            RecurringTransaction::withTrashed()
                ->where('to_account_id', $account->id)
                ->update(['status' => 'paused', 'to_account_id' => null]);

            return (bool) $account->forceDelete();
        });
    }

    /**
     * Get total net worth (assets minus active liabilities; may be negative).
     * Single definition shared by dashboard and snapshots.
     */
    public function getNetWorth(): float
    {
        return $this->getNetWorthFor(auth()->id());
    }

    public function getNetWorthFor(?string $userId): float
    {
        abort_unless($userId, 401);

        // Strip only the 'user' scope; keep SoftDeletingScope.
        $assets = (float) Account::withoutGlobalScope('user')
            ->where('user_id', $userId)
            ->whereNull('deleted_at')
            ->active()
            ->includedInNetWorth()
            ->sum('balance');

        $liabilities = (float) Debt::withoutGlobalScope('user')
            ->where('user_id', $userId)
            ->whereNull('deleted_at')
            ->where('status', '!=', 'paid_off')
            ->sum('current_balance');

        $lendingAssets = (float) Lending::withoutGlobalScope('user')
            ->where('user_id', $userId)
            ->whereNull('deleted_at')
            ->active()
            ->where('include_in_net_worth', true)
            ->sum('outstanding_balance');

        return $assets + $lendingAssets - $liabilities;
    }

    /**
     * Get total balance of liquid accounts (cash, bank, wallet) for emergency fund calculations.
     */
    public function getLiquidAssets(?string $userId = null): float
    {
        $targetUserId = $userId ?? auth()->id();

        return (float) Account::where('user_id', $targetUserId)
            ->active()
            ->includedInNetWorth()
            ->whereIn('type', ['cash', 'bank', 'wallet'])
            ->sum('balance');
    }

    /**
     * Get accounts summary grouped by type.
     */
    public function getSummaryByType(): Collection
    {
        return Account::active()
            ->selectRaw('type, COUNT(*) as count, SUM(balance) as total_balance')
            ->groupBy('type')
            ->get();
    }

    /**
     * Get net-worth-eligible accounts summary grouped by type.
     */
    public function getNetWorthBreakdown(): Collection
    {
        return Account::active()
            ->includedInNetWorth()
            ->selectRaw('type, COUNT(*) as count, SUM(balance) as total_balance')
            ->groupBy('type')
            ->orderByDesc('total_balance')
            ->get();
    }

    /** Recalculate balance from transactions, excluding virtual allocations. */
    public function recalculateBalance(Account $account): Account
    {
        return DB::transaction(function () use ($account) {
            $locked = Account::where('user_id', $account->user_id)
                ->whereKey($account->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $notAllocation = fn ($q) => $q->where(function ($q2) {
                $q2->whereNull('metadata->is_allocation')
                    ->orWhere('metadata->is_allocation', false);
            });

            $credits = $account->transactions()->credits()->tap($notAllocation)->sum('amount');
            $debits = $account->transactions()->debits()->tap($notAllocation)->sum('amount');
            $transferOut = $account->transactions()->ofType('transfer')->tap($notAllocation)->sum('amount');
            $transferIn = Transaction::where('user_id', $account->user_id)
                ->where('to_account_id', $account->getKey())
                ->where('type', 'transfer')
                ->tap($notAllocation)
                ->sum('amount');

            $locked->update([
                'balance' => round($locked->initial_balance + $credits + $transferIn - $debits - $transferOut, 2),
            ]);

            return $locked->fresh();
        });
    }

    /**
     * Reconcile an account balance with a bank statement, recording an auditable adjustment if delta != 0.
     */
    public function reconcile(Account $account, array $data): AccountReconciliation
    {
        return DB::transaction(function () use ($account, $data) {
            $locked = Account::where('user_id', $account->user_id)
                ->whereKey($account->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $previousBalance = round((float) $locked->balance, 2);
            $actualBalance = round((float) $data['actual_balance'], 2);
            $delta = round($actualBalance - $previousBalance, 2);
            $reason = $data['reason'] ?? null;
            $reconciledAt = $data['reconciliation_date'] ?? now()->toDateString();
            $transactionId = null;

            // If delta != 0, create explicit adjustment transaction
            if ($delta !== 0.0) {
                $isCredit = $delta > 0;
                $adjAmount = abs($delta);
                $type = $isCredit ? 'credit' : 'debit';
                $description = 'Balance Reconciliation Adjustment: '.($reason ?: ($isCredit ? 'Surplus' : 'Deficit'));

                $tx = new Transaction([
                    'account_id' => $locked->id,
                    'type' => $type,
                    'amount' => $adjAmount,
                    'description' => $description,
                    'transaction_date' => $reconciledAt,
                    'metadata' => [
                        'is_reconciliation' => true,
                        'previous_balance' => $previousBalance,
                        'actual_balance' => $actualBalance,
                        'delta' => $delta,
                    ],
                ]);
                $tx->user_id = $locked->user_id;
                $tx->save();

                $this->ledgerService->applyTransaction($tx);
                $transactionId = $tx->id;
            }

            // Always update account balance directly to actualBalance to guarantee exactness
            $locked->update(['balance' => $actualBalance]);

            $reconciliation = new AccountReconciliation([
                'account_id' => $locked->id,
                'transaction_id' => $transactionId,
                'previous_balance' => $previousBalance,
                'actual_balance' => $actualBalance,
                'delta' => $delta,
                'reason' => $reason,
                'reconciled_at' => $reconciledAt,
            ]);
            $reconciliation->user_id = $locked->user_id;
            $reconciliation->save();

            return $reconciliation->load(['account', 'transaction']);
        });
    }
}
