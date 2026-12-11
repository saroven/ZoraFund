<?php

namespace App\Modules\Snapshot\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Account\Services\AccountService;
use App\Modules\Snapshot\Models\Snapshot;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class SnapshotService
{
    /**
     * Generate a daily snapshot for a user.
     */
    public function generateDaily(string $userId): Snapshot
    {
        $today = now()->toDateString();

        // Keep SoftDeletingScope; strip only 'user'.
        $accounts = Account::withoutGlobalScope('user')
            ->where('user_id', $userId)
            ->whereNull('deleted_at')
            ->where('is_active', true)
            ->get();

        $netWorth = app(AccountService::class)->getNetWorthFor($userId);
        $totalBalance = $accounts->sum('balance');

        $notAllocation = fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false);

        // Monthly income/expense (excluding lending movements & virtual allocations)
        $monthlyIncome = Transaction::withoutGlobalScope('user')
            ->where('user_id', $userId)
            ->whereNull('deleted_at')
            ->where('type', 'credit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where($notAllocation)
            ->whereMonth('transaction_date', now()->month)
            ->whereYear('transaction_date', now()->year)
            ->sum('amount');

        $monthlyExpense = Transaction::withoutGlobalScope('user')
            ->where('user_id', $userId)
            ->whereNull('deleted_at')
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where($notAllocation)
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
        $categoryBreakdown = Transaction::withoutGlobalScope('user')
            ->where('user_id', $userId)
            ->whereNull('deleted_at')
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where($notAllocation)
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
                'total_transactions' => Transaction::withoutGlobalScope('user')
                    ->where('user_id', $userId)
                    ->whereNull('deleted_at')
                    ->count(),
                'account_breakdown' => $accountBreakdown,
                'category_breakdown' => $categoryBreakdown,
            ]
        );
    }

    /**
     * Get growth trend data for charts, month-aligned with the other widgets.
     * Explicit $from/$to (YYYY-MM-DD) win; otherwise last $months calendar months.
     */
    public function getGrowthTrend(int $months = 6, ?string $userId = null, ?string $from = null, ?string $to = null): Collection
    {
        $targetUserId = $userId ?? auth()->id();
        abort_unless($targetUserId, 401);

        if ($from && $to) {
            $startDate = Carbon::parse($from)->startOfDay();
            $endDate = Carbon::parse($to)->endOfDay();
        } else {
            $endDate = now()->endOfDay();
            $startDate = now()->subMonths($months - 1)->startOfMonth()->startOfDay();
        }

        $query = Snapshot::daily()->where('user_id', $targetUserId);

        return $query->whereBetween('snapshot_date', [$startDate->toDateString(), $endDate->toDateString()])
            ->orderBy('snapshot_date')
            ->limit($months * 32)
            ->get(['snapshot_date', 'total_net_worth', 'total_income', 'total_expense'])
            ->unique(fn ($s) => $s->snapshot_date->toDateString())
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
