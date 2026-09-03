<?php

namespace App\Modules\Account\Services;

use App\Modules\Account\Models\Account;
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
     * Get total net worth (sum of all active account balances minus active liabilities).
     */
    public function getNetWorth(): float
    {
        $assets = (float) Account::active()
            ->includedInNetWorth()
            ->sum('balance');

        $liabilities = (float) \App\Modules\Debt\Models\Debt::active()->sum('current_balance');

        return max(0, $assets - $liabilities);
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
     * Recalculate account balance from transactions.
     */
    public function recalculateBalance(Account $account): Account
    {
        $credits = $account->transactions()->credits()->sum('amount');
        $debits = $account->transactions()->debits()->sum('amount');

        $account->update([
            'balance' => $account->initial_balance + $credits - $debits,
        ]);

        return $account->fresh();
    }
}
