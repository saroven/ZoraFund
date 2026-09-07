<?php

namespace App\Modules\HealthScore\Services;

use App\Modules\Account\Services\AccountService;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Goal\Services\GoalService;
use App\Modules\Transaction\Services\TransactionService;

class HealthScoreService
{
    /**
     * Protection-first weighting: survival (runway + debt load) dominates
     * resilience; savings momentum matters; goals are aspirational.
     * Weights must sum to 1.0.
     */
    public const WEIGHTS = [
        'savings_rate' => 0.25,
        'emergency_fund' => 0.30,
        'debt_to_income' => 0.30,
        'goal_progress' => 0.15,
    ];

    public function __construct(
        private AccountService $accountService,
        private DebtService $debtService,
        private GoalService $goalService,
        private TransactionService $transactionService,
    ) {}

    public function getScore(): array
    {
        $monthly = $this->transactionService->getMonthlyTotals();
        $debtSummary = $this->debtService->getSummary();
        $goalSummary = $this->goalService->getSummary();
        $liquidAssets = $this->accountService->getLiquidAssets();

        $savingsRate = $this->computeSavingsRate($monthly['income'], $monthly['expense']);
        $emergencyFund = $this->computeEmergencyFund($liquidAssets, $monthly['expense']);
        $debtToIncome = $this->computeDebtToIncome($debtSummary['monthly_minimums'], $monthly['income']);
        $goalProgress = $this->computeGoalProgress($goalSummary['overall_progress']);

        $composite = (int) round(
            $savingsRate['score'] * self::WEIGHTS['savings_rate']
            + $emergencyFund['score'] * self::WEIGHTS['emergency_fund']
            + $debtToIncome['score'] * self::WEIGHTS['debt_to_income']
            + $goalProgress['score'] * self::WEIGHTS['goal_progress']
        );

        $grade = match (true) {
            $composite >= 80 => 'excellent',
            $composite >= 60 => 'good',
            $composite >= 30 => 'fair',
            default => 'critical',
        };

        return [
            'composite' => $composite,
            'grade' => $grade,
            'subs' => [
                'savings_rate' => $savingsRate,
                'emergency_fund' => $emergencyFund,
                'debt_to_income' => $debtToIncome,
                'goal_progress' => $goalProgress,
            ],
        ];
    }

    private function computeSavingsRate(float $income, float $expense): array
    {
        if ($income <= 0) {
            return ['value' => 0, 'score' => 0, 'label' => 'No income recorded'];
        }

        $rate = max(0, (($income - $expense) / $income) * 100);
        $score = (int) min(100, round($rate * (100 / 30)));

        return [
            'value' => round($rate, 1),
            'score' => $score,
            'label' => round($rate, 1).'% saved',
        ];
    }

    private function computeEmergencyFund(float $liquidAssets, float $monthlyExpense): array
    {
        if ($monthlyExpense <= 0) {
            $months = $liquidAssets > 0 ? 99 : 0;
        } else {
            $months = $liquidAssets / $monthlyExpense;
        }

        $score = (int) min(100, round($months * (100 / 6)));

        return [
            'value' => round($months, 1),
            'score' => $score,
            'label' => round($months, 1).' months runway',
        ];
    }

    private function computeDebtToIncome(float $monthlyMinimums, float $income): array
    {
        if ($income <= 0) {
            $ratio = $monthlyMinimums > 0 ? 100 : 0;
        } else {
            $ratio = ($monthlyMinimums / $income) * 100;
        }

        $score = (int) max(0, min(100, round(100 - ($ratio * (100 / 40)))));

        return [
            'value' => round($ratio, 1),
            'score' => $score,
            'label' => round($ratio, 1).'% DTI',
        ];
    }

    private function computeGoalProgress(float $overallProgress): array
    {
        $score = (int) min(100, round($overallProgress));

        return [
            'value' => round($overallProgress, 1),
            'score' => $score,
            'label' => round($overallProgress, 1).'% on track',
        ];
    }
}
