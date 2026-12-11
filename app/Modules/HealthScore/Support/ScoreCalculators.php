<?php

namespace App\Modules\HealthScore\Support;

/**
 * Shared financial-health scoring formulas.
 *
 * Used by both HealthScoreService (composite score) and
 * DiagnosticsService (detailed diagnostics) to guarantee
 * a single source of truth for every calculation.
 */
trait ScoreCalculators
{
    protected function computeSavingsRate(float $income, float $expense): array
    {
        if ($income <= 0) {
            return ['value' => 0, 'score' => 0, 'label' => 'No income recorded'];
        }

        $rate = round(max(0, (($income - $expense) / $income) * 100), 2);
        $score = (int) min(100, round($rate * (100 / 30)));

        return [
            'value' => round($rate, 1),
            'score' => $score,
            'label' => round($rate, 1).'% saved',
        ];
    }

    protected function computeEmergencyFund(float $liquidAssets, float $monthlyExpense): array
    {
        if ($monthlyExpense <= 0) {
            $months = $liquidAssets > 0 ? 99.0 : 0.0;
        } else {
            $months = round($liquidAssets / $monthlyExpense, 2);
        }

        $score = (int) min(100, round($months * (100 / 6)));

        return [
            'value' => round($months, 1),
            'score' => $score,
            'label' => round($months, 1).' months runway',
        ];
    }

    protected function computeDebtToIncome(float $monthlyMinimums, float $income): array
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

    protected function computeGoalProgress(float $overallProgress): array
    {
        $score = (int) min(100, round($overallProgress));

        return [
            'value' => round($overallProgress, 1),
            'score' => $score,
            'label' => round($overallProgress, 1).'% on track',
        ];
    }
}
