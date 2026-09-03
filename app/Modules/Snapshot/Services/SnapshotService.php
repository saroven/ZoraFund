<?php

namespace App\Modules\Snapshot\Services;

use App\Modules\Snapshot\Models\Snapshot;
use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Support\Collection;

class SnapshotService
{
    /**
     * Generate a daily snapshot for a user.
     */
    public function generateDaily(string $userId): Snapshot
    {
        $today = now()->toDateString();

        // Calculate totals
        $accounts = Account::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('is_active', true)
            ->get();

        $netWorth = $accounts->where('include_in_net_worth', true)->sum('balance');
        $totalBalance = $accounts->sum('balance');

        // Monthly income/expense
        $monthlyIncome = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'credit')
            ->whereMonth('transaction_date', now()->month)
            ->whereYear('transaction_date', now()->year)
            ->sum('amount');

        $monthlyExpense = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'debit')
            ->whereMonth('transaction_date', now()->month)
            ->whereYear('transaction_date', now()->year)
            ->sum('amount');

        // Account breakdown
        $accountBreakdown = $accounts->map(fn ($a) => [
            'id' => $a->id,
            'name' => $a->name,
            'type' => $a->type,
            'balance' => (float) $a->balance,
        ])->toArray();

        // Category breakdown
        $categoryBreakdown = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'debit')
            ->whereMonth('transaction_date', now()->month)
            ->whereYear('transaction_date', now()->year)
            ->selectRaw('category_id, SUM(amount) as total')
            ->groupBy('category_id')
            ->with('category:id,name,color')
            ->get()
            ->map(fn ($t) => [
                'category' => $t->category?->name ?? 'Uncategorized',
                'color' => $t->category?->color ?? '#6B7280',
                'total' => (float) $t->total,
            ])->toArray();

        return Snapshot::updateOrCreate(
            [
                'user_id' => $userId,
                'snapshot_date' => $today,
                'period_type' => 'daily',
            ],
            [
                'total_net_worth' => $netWorth,
                'total_income' => $monthlyIncome,
                'total_expense' => $monthlyExpense,
                'total_balance' => $totalBalance,
                'total_accounts' => $accounts->count(),
                'total_transactions' => Transaction::withoutGlobalScopes()
                    ->where('user_id', $userId)->count(),
                'account_breakdown' => $accountBreakdown,
                'category_breakdown' => $categoryBreakdown,
            ]
        );
    }

    /**
     * Get growth trend data for charts.
     */
    public function getGrowthTrend(int $months = 6, ?string $userId = null): Collection
    {
        $targetUserId = $userId ?? auth()->id();

        $query = Snapshot::daily();

        if ($targetUserId) {
            $query->where('user_id', $targetUserId);
        }

        return $query->where('snapshot_date', '>=', now()->subMonths($months))
            ->orderBy('snapshot_date')
            ->get(['snapshot_date', 'total_net_worth', 'total_income', 'total_expense'])
            ->unique('snapshot_date')
            ->map(function ($s) {
                return [
                    'snapshot_date' => $s->snapshot_date,
                    'total_net_worth' => (float) $s->total_net_worth,
                    'total_income' => (float) $s->total_income,
                    'total_expense' => (float) $s->total_expense,
                ];
            })
            ->values();
    }
}
