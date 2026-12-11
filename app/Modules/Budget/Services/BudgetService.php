<?php

namespace App\Modules\Budget\Services;

use App\Modules\Budget\Models\Budget;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Resources\V1\TransactionResource;
use Illuminate\Support\Carbon;

class BudgetService
{
    /**
     * Get monthly budget overview with category spending and status.
     */
    public function getMonthlyBudgetOverview(string $userId, ?string $month = null): array
    {
        $targetMonth = $month ?? Carbon::today()->format('Y-m');

        // Guard the raw query string: fall back to the current month instead of 500ing.
        try {
            $date = Carbon::createFromFormat('Y-m', $targetMonth);
            if ($date->format('Y-m') !== $targetMonth) {
                throw new \InvalidArgumentException('Invalid month.');
            }
        } catch (\Throwable) {
            $targetMonth = Carbon::today()->format('Y-m');
            $date = Carbon::createFromFormat('Y-m', $targetMonth);
        }

        // Fetch user expense categories
        $categories = Category::userCategories($userId)
            ->where(function ($q) {
                $q->where('type', 'expense')->orWhere('type', 'debit');
            })
            ->orderBy('name')
            ->get();

        // Fetch set budgets for this month
        $budgets = Budget::where('user_id', $userId)
            ->where('month', $targetMonth)
            ->get()
            ->keyBy('category_id');

        // Fetch actual monthly spent amounts per category (debit only:
        // transactions are credit|debit|transfer; 'expense' is a category
        // vocabulary, never a transaction type).
        $spentByCategory = Transaction::where('user_id', $userId)
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where(fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false))
            ->whereYear('transaction_date', $date->year)
            ->whereMonth('transaction_date', $date->month)
            ->selectRaw('category_id, SUM(amount) as total_spent')
            ->groupBy('category_id')
            ->pluck('total_spent', 'category_id');

        // Uncategorized debits (category_id null) never match a known category
        // loop iteration — count them toward the month total explicitly.
        $uncategorizedSpent = (float) Transaction::where('user_id', $userId)
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where(fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false))
            ->whereNull('category_id')
            ->whereYear('transaction_date', $date->year)
            ->whereMonth('transaction_date', $date->month)
            ->sum('amount');

        $categoryBudgets = [];
        $totalBudgeted = 0;
        $totalSpent = 0;
        $budgetedSpent = 0;

        foreach ($categories as $category) {
            $budgetObj = $budgets->get($category->id);
            $budgetAmount = $budgetObj ? (float) $budgetObj->amount : 0;
            $spentAmount = (float) ($spentByCategory->get($category->id) ?? 0);
            // Uncapped: overruns stay visible numerically (bars clamp at render).
            $remaining = $budgetAmount - $spentAmount;
            // Uncapped: overruns stay visible numerically (bars clamp at render).
            $percentage = $budgetAmount > 0 ? round(($spentAmount / $budgetAmount) * 100, 1) : 0;

            $status = 'unbudgeted';
            if ($budgetAmount > 0) {
                if ($spentAmount > $budgetAmount) {
                    $status = 'exceeded';
                } elseif ($percentage >= 80) {
                    $status = 'warning';
                } else {
                    $status = 'good';
                }
            }

            if ($budgetAmount > 0) {
                $totalBudgeted += $budgetAmount;
                $budgetedSpent += $spentAmount;
            }
            $totalSpent += $spentAmount;

            $categoryBudgets[] = [
                'id' => $budgetObj?->id,
                'category_id' => $category->id,
                'category_name' => $category->name,
                'category_color' => $category->color,
                'budget_amount' => $budgetAmount,
                'spent_amount' => $spentAmount,
                'remaining' => $remaining,
                'percentage' => $percentage,
                'status' => $status,
                'notes' => $budgetObj?->notes,
            ];
        }

        // Overall usage is scoped to budgeted categories only; unbudgeted spend
        // is reported in total_spent but must not inflate the usage rate.
        // remaining_budget is budgeted-only too (may be negative on overrun).
        $overallPercentage = $totalBudgeted > 0 ? round(($budgetedSpent / $totalBudgeted) * 100, 1) : 0;
        $totalSpent += $uncategorizedSpent;

        return [
            'month' => $targetMonth,
            'month_label' => $date->format('F Y'),
            'total_budgeted' => $totalBudgeted,
            'total_spent' => $totalSpent,
            'uncategorized_spent' => $uncategorizedSpent,
            'remaining_budget' => $totalBudgeted - $budgetedSpent,
            'overall_percentage' => $overallPercentage,
            'categories' => $categoryBudgets,
        ];
    }

    /**
     * Set or update category budget for a month.
     */
    public function setBudget(array $data): Budget
    {
        $userId = auth()->id();
        $month = $data['month'] ?? Carbon::today()->format('Y-m');

        // Direct assignment (not mass assignment) so user_id stays out of $fillable.
        $budget = Budget::where('user_id', $userId)
            ->where('category_id', $data['category_id'])
            ->where('month', $month)
            ->first() ?? new Budget;
        $budget->user_id = $userId;
        $budget->category_id = $data['category_id'];
        $budget->month = $month;
        $budget->amount = $data['amount'];
        $budget->notes = $data['notes'] ?? null;
        $budget->save();

        return $budget;
    }

    /**
     * Delete a category budget rule.
     */
    public function deleteBudget(Budget $budget): bool
    {
        return $budget->delete();
    }

    /**
     * Get deep category budget performance, pacing, 6-month history, and contributing transactions.
     */
    public function getCategoryBudgetDetail(string $userId, string $categoryId, ?string $month = null): array
    {
        $targetMonth = $month ?? Carbon::today()->format('Y-m');

        try {
            $date = Carbon::createFromFormat('Y-m', $targetMonth);
            if ($date->format('Y-m') !== $targetMonth) {
                throw new \InvalidArgumentException('Invalid month.');
            }
        } catch (\Throwable) {
            $targetMonth = Carbon::today()->format('Y-m');
            $date = Carbon::createFromFormat('Y-m', $targetMonth);
        }

        $category = Category::userCategories($userId)
            ->where('id', $categoryId)
            ->firstOrFail();

        $budget = Budget::where('user_id', $userId)
            ->where('category_id', $categoryId)
            ->where('month', $targetMonth)
            ->first();

        $spentAmount = (float) Transaction::where('user_id', $userId)
            ->where('category_id', $categoryId)
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where(fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false))
            ->whereYear('transaction_date', $date->year)
            ->whereMonth('transaction_date', $date->month)
            ->sum('amount');

        $budgetAmount = $budget ? (float) $budget->amount : 0.0;
        $remaining = $budgetAmount > 0 ? ($budgetAmount - $spentAmount) : 0.0;
        $percentage = $budgetAmount > 0 ? round(($spentAmount / $budgetAmount) * 100, 1) : 0.0;

        $status = 'unbudgeted';
        if ($budgetAmount > 0) {
            if ($spentAmount > $budgetAmount) {
                $status = 'exceeded';
            } elseif ($percentage >= 80) {
                $status = 'warning';
            } else {
                $status = 'good';
            }
        }

        // Pacing metrics
        $now = Carbon::today();
        $isCurrentMonth = ($date->year === $now->year && $date->month === $now->month);
        $isPastMonth = $date->copy()->endOfMonth()->isBefore($now);

        $daysInMonth = $date->daysInMonth;
        if ($isCurrentMonth) {
            $currentDay = $now->day;
            $daysRemaining = max(1, $daysInMonth - $currentDay + 1);
            $daysElapsed = max(1, $currentDay);
        } elseif ($isPastMonth) {
            $currentDay = $daysInMonth;
            $daysRemaining = 0;
            $daysElapsed = $daysInMonth;
        } else {
            $currentDay = 0;
            $daysRemaining = $daysInMonth;
            $daysElapsed = 0;
        }

        $isOverBudget = $budgetAmount > 0 && ($spentAmount > $budgetAmount);
        $overAmount = $isOverBudget ? round($spentAmount - $budgetAmount, 2) : 0.0;
        $safeDailySpend = ($budgetAmount > 0 && ! $isOverBudget && $daysRemaining > 0)
            ? round(max(0, $budgetAmount - $spentAmount) / $daysRemaining, 2)
            : 0.0;
        $currentDailySpend = $daysElapsed > 0 ? round($spentAmount / $daysElapsed, 2) : 0.0;
        $projectedSpend = $daysElapsed > 0 ? round(($spentAmount / $daysElapsed) * $daysInMonth, 2) : $spentAmount;

        // 6-month historical trend
        $historyMonths = [];
        for ($i = 5; $i >= 0; $i--) {
            $historyMonths[] = $date->copy()->subMonths($i)->format('Y-m');
        }

        $historicalBudgets = Budget::where('user_id', $userId)
            ->where('category_id', $categoryId)
            ->whereIn('month', $historyMonths)
            ->pluck('amount', 'month');

        $startDate = $date->copy()->subMonths(5)->startOfMonth()->toDateString();
        $endDate = $date->copy()->endOfMonth()->toDateString();

        $historicalTxs = Transaction::where('user_id', $userId)
            ->where('category_id', $categoryId)
            ->where('type', 'debit')
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where(fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false))
            ->where('transaction_date', '>=', $startDate)
            ->where('transaction_date', '<', Carbon::parse($endDate)->addDay()->format('Y-m-d'))
            ->get(['amount', 'transaction_date']);

        $history = [];
        foreach ($historyMonths as $mStr) {
            $mDate = Carbon::createFromFormat('Y-m', $mStr);
            $bAmount = isset($historicalBudgets[$mStr]) ? (float) $historicalBudgets[$mStr] : null;
            $sAmount = (float) $historicalTxs->filter(function ($t) use ($mStr) {
                return $t->transaction_date?->format('Y-m') === $mStr;
            })->sum('amount');
            $pct = ($bAmount && $bAmount > 0) ? round(($sAmount / $bAmount) * 100, 1) : null;

            $history[] = [
                'month' => $mStr,
                'month_label' => $mDate->format('M Y'),
                'budget_amount' => $bAmount,
                'spent_amount' => $sAmount,
                'percentage' => $pct,
            ];
        }

        // Transactions in this category during the target month
        $recentTxs = Transaction::with(['account', 'category'])
            ->where('user_id', $userId)
            ->where('category_id', $categoryId)
            ->where('type', 'debit')
            ->whereYear('transaction_date', $date->year)
            ->whereMonth('transaction_date', $date->month)
            ->orderByDesc('transaction_date')
            ->orderByDesc('created_at')
            ->limit(25)
            ->get();

        return [
            'id' => $budget?->id,
            'category_id' => $category->id,
            'category' => [
                'id' => $category->id,
                'name' => $category->name,
                'color' => $category->color,
                'type' => $category->type,
            ],
            'month' => $targetMonth,
            'month_label' => $date->format('F Y'),
            'budget_amount' => $budgetAmount,
            'spent_amount' => $spentAmount,
            'remaining' => $remaining,
            'percentage' => $percentage,
            'status' => $status,
            'notes' => $budget?->notes,
            'pacing' => [
                'days_in_month' => $daysInMonth,
                'current_day' => $currentDay,
                'days_remaining' => $daysRemaining,
                'safe_daily_spend' => $safeDailySpend,
                'current_daily_spend' => $currentDailySpend,
                'projected_spend' => $projectedSpend,
                'is_over_budget' => $isOverBudget,
                'over_amount' => $overAmount,
            ],
            'history' => $history,
            'recent_transactions' => TransactionResource::collection($recentTxs),
        ];
    }
}
