<?php

namespace App\Modules\Insight\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Goal\Models\Goal;
use App\Modules\Insight\Models\Insight;
use App\Modules\Transaction\Models\Transaction;

class InsightEngine
{
    /**
     * Run all insight rules for a user.
     */
    public function analyze(string $userId): void
    {
        $this->checkHighSpending($userId);
        $this->checkGoalProgress($userId);
        $this->checkIncomeDrop($userId);
        $this->checkLowBalance($userId);
        $this->checkSpendingSpike($userId);
    }

    /**
     * Upsert a single active insight per user/type/key.
     *
     * Match is user_id + type + data key only (never is_read), DB-agnostic
     * (no data-> JSON-path where clause). Existing is_read=true is preserved.
     */
    private function upsertInsight(string $userId, string $type, ?string $key, mixed $keyValue, array $attributes): void
    {
        $candidates = Insight::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', $type)
            ->where(function ($q) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->get();

        $existing = $candidates->first(function ($insight) use ($key, $keyValue) {
            if ($key === null) {
                return true;
            }
            $data = is_array($insight->data) ? $insight->data : [];

            // Loose compare: null category (uncategorized) vs null, uuid vs string.
            return ($data[$key] ?? null) == $keyValue;
        });

        if ($existing) {
            $existing->update($attributes);

            return;
        }

        $data = $attributes['data'] ?? [];
        if ($key !== null && ! array_key_exists($key, $data)) {
            $data[$key] = $keyValue;
        }

        Insight::create(array_merge($attributes, [
            'user_id' => $userId,
            'type' => $type,
            'data' => $data,
            'is_read' => false,
        ]));
    }

    /**
     * Rule: High spending in a category (> 30% of monthly expense).
     */
    private function checkHighSpending(string $userId): void
    {
        $totalExpense = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'debit')
            ->whereMonth('transaction_date', now()->month)
            ->whereYear('transaction_date', now()->year)
            ->sum('amount');

        if ($totalExpense <= 0) {
            return;
        }

        $categorySpending = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'debit')
            ->whereMonth('transaction_date', now()->month)
            ->whereYear('transaction_date', now()->year)
            ->selectRaw('category_id, SUM(amount) as total')
            ->groupBy('category_id')
            ->with('category:id,name')
            ->get();

        foreach ($categorySpending as $spending) {
            $percentage = ($spending->total / $totalExpense) * 100;
            if ($percentage > 30) {
                $categoryName = $spending->category?->name ?? 'Uncategorized';
                $this->upsertInsight(
                    $userId,
                    'high_spending',
                    'category_id',
                    $spending->category_id,
                    [
                        'title' => "High spending on {$categoryName}",
                        'description' => "You've spent ".number_format($percentage, 1)."% of your monthly expenses on {$categoryName} (৳".number_format($spending->total, 2).').',
                        'severity' => $percentage > 50 ? 'critical' : 'warning',
                        'data' => [
                            'category_id' => $spending->category_id,
                            'amount' => $spending->total,
                            'percentage' => $percentage,
                        ],
                        'expires_at' => now()->endOfMonth(),
                    ]
                );
            }
        }
    }

    /**
     * Rule: Goal at risk (behind schedule by > 20%).
     */
    private function checkGoalProgress(string $userId): void
    {
        $goals = Goal::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('status', 'active')
            ->whereNotNull('target_date')
            ->get();

        foreach ($goals as $goal) {
            if (! $goal->is_on_track && ! $goal->is_overdue) {
                $this->upsertInsight(
                    $userId,
                    'goal_at_risk',
                    'goal_id',
                    $goal->id,
                    [
                        'title' => "Goal '{$goal->name}' is behind schedule",
                        'description' => "You're at {$goal->progress_percentage}% progress with {$goal->days_remaining} days remaining. Consider increasing your savings rate.",
                        'severity' => 'warning',
                        'data' => [
                            'goal_id' => $goal->id,
                            'progress' => $goal->progress_percentage,
                            'days_remaining' => $goal->days_remaining,
                        ],
                        'is_actionable' => true,
                        'action_url' => '/goals',
                        'expires_at' => $goal->target_date,
                    ]
                );
            }
        }
    }

    /**
     * Rule: Income dropped > 20% compared to last month.
     */
    private function checkIncomeDrop(string $userId): void
    {
        // Gate until mid-month (day 15+) to prevent false positives when comparing partial month to full month
        if (now()->day < 15) {
            return;
        }

        $thisMonthIncome = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'credit')
            ->whereMonth('transaction_date', now()->month)
            ->whereYear('transaction_date', now()->year)
            ->sum('amount');

        $lastMonthIncome = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'credit')
            ->whereMonth('transaction_date', now()->subMonth()->month)
            ->whereYear('transaction_date', now()->subMonth()->year)
            ->sum('amount');

        if ($lastMonthIncome > 0) {
            $changePercent = (($thisMonthIncome - $lastMonthIncome) / $lastMonthIncome) * 100;

            if ($changePercent < -20) {
                $this->upsertInsight(
                    $userId,
                    'income_drop',
                    null,
                    null,
                    [
                        'title' => 'Income has decreased significantly',
                        'description' => 'Your income this month (৳'.number_format($thisMonthIncome, 2).') is '.number_format(abs($changePercent), 1).'% lower than last month.',
                        'severity' => abs($changePercent) > 50 ? 'critical' : 'warning',
                        'data' => [
                            'this_month' => $thisMonthIncome,
                            'last_month' => $lastMonthIncome,
                            'change_percent' => $changePercent,
                        ],
                        'expires_at' => now()->endOfMonth(),
                    ]
                );
            }
        }
    }

    /**
     * Rule: Account balance below ৳1,000.
     */
    private function checkLowBalance(string $userId): void
    {
        $lowBalanceAccounts = Account::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('is_active', true)
            ->where('balance', '<', 1000)
            ->get();

        foreach ($lowBalanceAccounts as $account) {
            $this->upsertInsight(
                $userId,
                'low_balance',
                'account_id',
                $account->id,
                [
                    'title' => "Low balance in {$account->name}",
                    'description' => "Your {$account->name} account has only ৳".number_format($account->balance, 2).' remaining.',
                    'severity' => $account->balance < 100 ? 'critical' : 'warning',
                    'data' => [
                        'account_id' => $account->id,
                        'balance' => $account->balance,
                    ],
                    'expires_at' => now()->addDays(7),
                ]
            );
        }
    }

    /**
     * Rule: Spending spike (today's spending > 3x daily average).
     */
    private function checkSpendingSpike(string $userId): void
    {
        $todaySpending = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'debit')
            ->whereDate('transaction_date', today())
            ->sum('amount');

        $avgDailySpending = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'debit')
            ->where('transaction_date', '>=', now()->subDays(30))
            ->where('transaction_date', '<', today())
            ->selectRaw('AVG(daily_total) as avg_daily')
            ->fromSub(
                Transaction::withoutGlobalScopes()
                    ->where('user_id', $userId)
                    ->where('type', 'debit')
                    ->where('transaction_date', '>=', now()->subDays(30))
                    ->where('transaction_date', '<', today())
                    ->selectRaw('transaction_date, SUM(amount) as daily_total')
                    ->groupBy('transaction_date'),
                'daily_totals'
            )
            ->value('avg_daily') ?? 0;

        if ($avgDailySpending > 0 && $todaySpending > ($avgDailySpending * 3)) {
            $this->upsertInsight(
                $userId,
                'spending_spike',
                null,
                null,
                [
                    'title' => 'Unusual spending detected today',
                    'description' => "You've spent ৳".number_format($todaySpending, 2).' today, which is '.number_format($todaySpending / $avgDailySpending, 1).'x your daily average.',
                    'severity' => 'info',
                    'data' => [
                        'today' => $todaySpending,
                        'daily_average' => $avgDailySpending,
                    ],
                    'expires_at' => now()->endOfDay(),
                ]
            );
        }
    }
}
