<?php

namespace App\Modules\Account\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Support\Collection;
use Illuminate\Pagination\LengthAwarePaginator;

class AccountService
{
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

        if (isset($filters['search']) && !empty($filters['search'])) {
            $driver = \Illuminate\Support\Facades\DB::connection()->getDriverName();
            $likeOp = $driver === 'pgsql' ? 'ilike' : 'like';
            $query->where('name', $likeOp, '%' . $filters['search'] . '%');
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

        $liabilities = (float) \App\Modules\Debt\Models\Debt::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->active()
            ->sum('current_balance');

        return $assets - $liabilities;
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
        return \Illuminate\Support\Facades\DB::transaction(function () use ($account) {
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
}
