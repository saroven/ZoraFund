<?php

namespace App\Modules\Insight\Services;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Goal\Models\Goal;
use App\Modules\Insight\Models\Insight;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Support\Facades\DB;

class InsightEngine
{
    /**
     * Run all insight rules for a user.
     */
    public function analyze(string $userId): void
    {
        $user = User::find($userId);
        $currency = $user->currency ?? 'BDT';

        $this->checkHighSpending($userId, $currency);
        $this->checkGoalProgress($userId);
        $this->checkIncomeDrop($userId, $currency);
        $this->checkLowBalance($userId, $currency);
        $this->checkSpendingSpike($userId, $currency);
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
     * Mark existing active insights as expired when condition no longer holds.
     */
    private function resolveInsight(string $userId, string $type, ?string $key = null, mixed $keyValue = null): void
    {
        $candidates = Insight::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', $type)
            ->active()
            ->get();

        foreach ($candidates as $insight) {
            if ($key === null) {
                $insight->update(['expires_at' => now()]);
            } else {
                $data = is_array($insight->data) ? $insight->data : [];
                if (($data[$key] ?? null) == $keyValue) {
                    $insight->update(['expires_at' => now()]);
                }
            }
        }
    }

    /**
     * Rule: High spending in a category (> 30% of monthly expense).
     */
    private function checkHighSpending(string $userId, string $currency): void
    {
        $startOfMonth = now()->startOfMonth();
        $endOfMonth = now()->endOfMonth();

        $totalExpense = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->sum('amount');

        if ($totalExpense <= 0) {
            $this->resolveInsight($userId, 'high_spending');

            return;
        }

        $categorySpending = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->whereBetween('transaction_date', [$startOfMonth, $endOfMonth])
            ->selectRaw('category_id, SUM(amount) as total')
            ->groupBy('category_id')
            ->with('category:id,name')
            ->get();

        $flaggedCategoryIds = [];

        foreach ($categorySpending as $spending) {
            $percentage = ($spending->total / $totalExpense) * 100;
            if ($percentage > 30) {
                $flaggedCategoryIds[] = $spending->category_id;
                $categoryName = $spending->category?->name ?? 'Uncategorized';
                $this->upsertInsight(
                    $userId,
                    'high_spending',
                    'category_id',
                    $spending->category_id,
                    [
                        'title' => "High spending on {$categoryName}",
                        'description' => sprintf("You've spent %.1f%% of your monthly expenses on %s (%s %s).", $percentage, $categoryName, $currency, number_format($spending->total, 2)),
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

        // Resolve active insights for categories that are no longer > 30%
        $activeInsights = Insight::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'high_spending')
            ->active()
            ->get();

        foreach ($activeInsights as $insight) {
            $catId = is_array($insight->data) ? ($insight->data['category_id'] ?? null) : null;
            if (! in_array($catId, $flaggedCategoryIds, true)) {
                $insight->update(['expires_at' => now()]);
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

        $atRiskGoalIds = [];

        foreach ($goals as $goal) {
            if (! $goal->is_on_track && ! $goal->is_overdue) {
                $atRiskGoalIds[] = $goal->id;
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

        // Resolve insights for goals that are now on track or completed
        $activeInsights = Insight::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'goal_at_risk')
            ->active()
            ->get();

        foreach ($activeInsights as $insight) {
            $gId = is_array($insight->data) ? ($insight->data['goal_id'] ?? null) : null;
            if (! in_array($gId, $atRiskGoalIds, true)) {
                $insight->update(['expires_at' => now()]);
            }
        }
    }

    /**
     * Rule: Income dropped > 20% compared to last month.
     */
    private function checkIncomeDrop(string $userId, string $currency): void
    {
        // Gate until mid-month (day 15+) to prevent false positives when comparing partial month to full month
        if (now()->day < 15) {
            return;
        }

        $thisMonthStart = now()->startOfMonth();
        $thisMonthEnd = now()->endOfMonth();
        $lastMonthStart = now()->subMonth()->startOfMonth();
        $lastMonthEnd = now()->subMonth()->endOfMonth();

        $thisMonthIncome = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'credit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->whereBetween('transaction_date', [$thisMonthStart, $thisMonthEnd])
            ->sum('amount');

        $lastMonthIncome = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'credit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->whereBetween('transaction_date', [$lastMonthStart, $lastMonthEnd])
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
                        'description' => sprintf('Your income this month (%s %s) is %.1f%% lower than last month.', $currency, number_format($thisMonthIncome, 2), abs($changePercent)),
                        'severity' => abs($changePercent) > 50 ? 'critical' : 'warning',
                        'data' => [
                            'this_month' => $thisMonthIncome,
                            'last_month' => $lastMonthIncome,
                            'change_percent' => $changePercent,
                        ],
                        'expires_at' => now()->endOfMonth(),
                    ]
                );
            } else {
                $this->resolveInsight($userId, 'income_drop');
            }
        }
    }

    /**
     * Rule: Account balance below threshold (1,000).
     */
    private function checkLowBalance(string $userId, string $currency): void
    {
        $allAccounts = Account::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('is_active', true)
            ->get();

        $lowBalanceAccountIds = [];

        foreach ($allAccounts as $account) {
            if ($account->balance < 1000) {
                $lowBalanceAccountIds[] = $account->id;
                $accCurrency = $account->currency ?? $currency;
                $this->upsertInsight(
                    $userId,
                    'low_balance',
                    'account_id',
                    $account->id,
                    [
                        'title' => "Low balance in {$account->name}",
                        'description' => sprintf('Your %s account has only %s %s remaining.', $account->name, $accCurrency, number_format($account->balance, 2)),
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

        // Auto-resolve low_balance insights for accounts whose balance is now >= 1000
        $activeInsights = Insight::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'low_balance')
            ->active()
            ->get();

        foreach ($activeInsights as $insight) {
            $accId = is_array($insight->data) ? ($insight->data['account_id'] ?? null) : null;
            if (! in_array($accId, $lowBalanceAccountIds, true)) {
                $insight->update(['expires_at' => now()]);
            }
        }
    }

    /**
     * Rule: Spending spike (today's spending > 3x daily average).
     */
    private function checkSpendingSpike(string $userId, string $currency): void
    {
        $today = today();

        $todaySpending = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->whereDate('transaction_date', $today)
            ->sum('amount');

        $subquery = Transaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where('transaction_date', '>=', now()->subDays(30))
            ->where('transaction_date', '<', $today)
            ->selectRaw('transaction_date, SUM(amount) as daily_total')
            ->groupBy('transaction_date');

        $avgDailySpending = (float) (DB::query()
            ->fromSub($subquery, 'daily_totals')
            ->avg('daily_total') ?? 0);

        if ($avgDailySpending > 0 && $todaySpending > ($avgDailySpending * 3)) {
            $this->upsertInsight(
                $userId,
                'spending_spike',
                null,
                null,
                [
                    'title' => 'Unusual spending detected today',
                    'description' => sprintf("You've spent %s %s today, which is %.1fx your daily average.", $currency, number_format($todaySpending, 2), $todaySpending / $avgDailySpending),
                    'severity' => 'info',
                    'data' => [
                        'today' => $todaySpending,
                        'daily_average' => $avgDailySpending,
                    ],
                    'expires_at' => now()->endOfDay(),
                ]
            );
        } else {
            $this->resolveInsight($userId, 'spending_spike');
        }
    }
}
