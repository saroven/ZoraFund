<?php

namespace App\Modules\Budget\Services;

use App\Modules\Budget\Models\Budget;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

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

        // Fetch actual monthly spent amounts per category (both outflow vocabularies)
        $spentByCategory = Transaction::where('user_id', $userId)
            ->whereIn('type', ['debit', 'expense'])
            ->whereYear('transaction_date', $date->year)
            ->whereMonth('transaction_date', $date->month)
            ->selectRaw('category_id, SUM(amount) as total_spent')
            ->groupBy('category_id')
            ->pluck('total_spent', 'category_id');

        $categoryBudgets = [];
        $totalBudgeted = 0;
        $totalSpent = 0;
        $budgetedSpent = 0;

        foreach ($categories as $category) {
            $budgetObj = $budgets->get($category->id);
            $budgetAmount = $budgetObj ? (float) $budgetObj->amount : 0;
            $spentAmount = (float) ($spentByCategory->get($category->id) ?? 0);
            $remaining = max(0, $budgetAmount - $spentAmount);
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
                'category_icon' => $category->icon,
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
        $overallPercentage = $totalBudgeted > 0 ? round(($budgetedSpent / $totalBudgeted) * 100, 1) : 0;

        return [
            'month' => $targetMonth,
            'month_label' => $date->format('F Y'),
            'total_budgeted' => $totalBudgeted,
            'total_spent' => $totalSpent,
            'remaining_budget' => max(0, $totalBudgeted - $totalSpent),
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
            ->first() ?? new Budget();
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
}
