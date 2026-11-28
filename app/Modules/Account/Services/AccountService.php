<?php

namespace App\Modules\Account\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Account\Models\AccountReconciliation;
use App\Modules\Debt\Models\Debt;
use App\Modules\Lending\Models\Lending;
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

    /**
     * Delete an account (soft delete).
     */
    public function delete(Account $account): bool
    {
        return $account->delete();
    }

    /**
     * Restore a soft-deleted account.
     */
    public function restore(Account $account): bool
    {
        return (bool) $account->restore();
    }

    /**
     * Hard purge an account and cascade dependent transactions.
     */
    public function purge(Account $account): bool
    {
        return (bool) $account->forceDelete();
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

        $assets = (float) Account::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->active()
            ->includedInNetWorth()
            ->sum('balance');

        $liabilities = (float) Debt::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->active()
            ->sum('current_balance');

        $lendingAssets = (float) Lending::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->active()
            ->where('include_in_net_worth', true)
            ->sum('outstanding_balance');

        return $assets + $lendingAssets - $liabilities;
    }

    /**
     * Get total balance of liquid accounts (cash, bank, wallet) for emergency fund calculations.
     */
    public function getLiquidAssets(): float
    {
        return (float) Account::where('user_id', auth()->id())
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

    /**
     * Recalculate account balance from transactions.
     */
    public function recalculateBalance(Account $account): Account
    {
        return DB::transaction(function () use ($account) {
            $locked = Account::where('user_id', $account->user_id)
                ->whereKey($account->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $credits = $account->transactions()->credits()->sum('amount');
            $debits = $account->transactions()->debits()->sum('amount');
            $transferOut = $account->transactions()->ofType('transfer')->sum('amount');
            $transferIn = Transaction::where('user_id', $account->user_id)
                ->where('to_account_id', $account->getKey())
                ->where('type', 'transfer')
                ->sum('amount');

            $locked->update([
                'balance' => $locked->initial_balance + $credits + $transferIn - $debits - $transferOut,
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

            $previousBalance = (float) $locked->balance;
            $actualBalance = (float) $data['actual_balance'];
            $delta = round($actualBalance - $previousBalance, 2);
            $reason = $data['reason'] ?? null;
            $reconciledAt = $data['reconciliation_date'] ?? now()->toDateString();
            $transactionId = null;

            // If delta != 0, create explicit adjustment transaction
            if (abs($delta) >= 0.01) {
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
