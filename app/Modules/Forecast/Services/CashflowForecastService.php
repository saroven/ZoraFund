<?php

namespace App\Modules\Forecast\Services;

use App\Modules\Account\Services\AccountService;
use App\Modules\Recurring\Services\RecurringTransactionService;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class CashflowForecastService
{
    public function __construct(
        private TransactionService $transactionService,
        private RecurringTransactionService $recurringService,
        private AccountService $accountService,
    ) {}

    public function getForecast(int $historicalMonths = 6, int $projectedMonths = 6): array
    {
        $history = $this->transactionService->getMonthlyTrend($historicalMonths);
        $recurring = $this->recurringService->getSummary();
        $currentNetWorth = $this->accountService->getNetWorth();

        $recurringIncome = (float) $recurring['monthly_inflow'];
        $recurringExpense = (float) $recurring['monthly_expense'];

        $variableIncome = $this->variableIncome($history, $recurringIncome);
        $variableExpense = $this->variableExpense($history, $recurringExpense);

        $projected = $this->buildProjection(
            $projectedMonths,
            $recurringIncome,
            $recurringExpense,
            $variableIncome,
            $variableExpense,
            $currentNetWorth,
        );

        $series = $this->buildSeries($history, $projected);

        $deficitMonth = null;
        foreach ($projected as $p) {
            if ($p['projected_balance'] < 0) {
                $deficitMonth = $p['month'];
                break;
            }
        }

        $lastHistory = $history->last();
        $avgIncome = $this->averageIncome($history);
        $avgExpense = $this->averageExpense($history);

        return [
            'series' => $series->values()->toArray(),
            'summary' => [
                'avg_monthly_income' => $avgIncome,
                'avg_monthly_expense' => $avgExpense,
                'recurring_income' => $recurringIncome,
                'recurring_expense' => $recurringExpense,
                'current_net_worth' => $currentNetWorth,
                'projected_net_worth' => $projected ? end($projected)['projected_balance'] : $currentNetWorth,
                'deficit_warning' => $deficitMonth,
            ],
        ];
    }

    /**
     * Average monthly income from months that actually had income.
     */
    private function averageIncome(Collection $history): float
    {
        $months = $history->filter(fn ($h) => $h['income'] > 0);
        return $months->isNotEmpty() ? round($months->avg('income'), 2) : 0;
    }

    /**
     * Average monthly expense from months that actually had expenses.
     */
    private function averageExpense(Collection $history): float
    {
        $months = $history->filter(fn ($h) => $h['expense'] > 0);
        return $months->isNotEmpty() ? round($months->avg('expense'), 2) : 0;
    }

    /**
     * Variable (non-recurring) income = actual income - recurring income.
     * Average the positive variable portions across months that had them.
     */
    private function variableIncome(Collection $history, float $recurringIncome): float
    {
        $variableAmounts = $history
            ->pluck('income')
            ->map(fn ($income) => max(0, $income - $recurringIncome))
            ->filter(fn ($v) => $v > 0);

        return $variableAmounts->isNotEmpty() ? round($variableAmounts->avg(), 2) : 0;
    }

    /**
     * Variable (non-recurring) expense = actual expense - recurring expense.
     * Average the positive variable portions across months that had them.
     */
    private function variableExpense(Collection $history, float $recurringExpense): float
    {
        $variableAmounts = $history
            ->pluck('expense')
            ->map(fn ($expense) => max(0, $expense - $recurringExpense))
            ->filter(fn ($v) => $v > 0);

        return $variableAmounts->isNotEmpty() ? round($variableAmounts->avg(), 2) : 0;
    }

    /**
     * Build forward projection: recurring + variable = projected monthly flow.
     * Balance rolls forward from current net worth.
     */
    private function buildProjection(
        int $months,
        float $recurringIncome,
        float $recurringExpense,
        float $variableIncome,
        float $variableExpense,
        float $startingBalance,
    ): array {
        $result = [];
        $runningBalance = $startingBalance;
        $startDate = now()->addMonthNoOverflow()->startOfMonth();

        for ($i = 0; $i < $months; $i++) {
            $date = $startDate->copy()->addMonths($i);
            $monthKey = $date->format('Y-m');

            $projectedIncome = round($recurringIncome + $variableIncome, 2);
            $projectedExpense = round($recurringExpense + $variableExpense, 2);
            $projectedNet = round($projectedIncome - $projectedExpense, 2);
            $runningBalance += $projectedNet;

            $result[] = [
                'month' => $monthKey,
                'income' => $projectedIncome,
                'expense' => $projectedExpense,
                'net' => $projectedNet,
                'projected_balance' => round($runningBalance, 2),
                'is_projected' => true,
            ];
        }

        return $result;
    }

    /**
     * Build merged series: historical months show actual flows only,
     * projected months show projected flows + rolling balance.
     */
    private function buildSeries(Collection $history, array $projected): Collection
    {
        $series = collect();

        foreach ($history as $h) {
            $series->push([
                'month' => $h['month'],
                'income' => $h['income'],
                'expense' => $h['expense'],
                'net' => $h['net'],
                'projected_balance' => null,
                'is_projected' => false,
            ]);
        }

        foreach ($projected as $p) {
            $series->push($p);
        }

        return $series;
    }
}
