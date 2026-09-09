<?php

namespace App\Modules\HealthScore\Services;

use App\Modules\HealthScore\Support\ScoreCalculators;

/**
 * Produces a detailed diagnostic breakdown of the user's financial health.
 *
 * Receives pre-fetched raw data from HealthScoreService to avoid
 * redundant database queries. Uses ScoreCalculators trait for
 * formula consistency.
 */
class DiagnosticsService
{
    use ScoreCalculators;

    /**
     * Build diagnostic items from pre-fetched raw financial data.
     *
     * @param  array  $raw  ['monthly' => [...], 'debtSummary' => [...], 'goalSummary' => [...], 'liquidAssets' => float]
     * @return array<int, array{key:string, label:string, value:string, score:int, recommendation:string}>
     */
    public function buildDiagnostics(array $raw): array
    {
        $monthly = $raw['monthly'];
        $debtSummary = $raw['debtSummary'];
        $goalSummary = $raw['goalSummary'];
        $liquidAssets = $raw['liquidAssets'];

        $diagnostics = [];

        // Savings Rate
        $savings = $this->computeSavingsRate($monthly['income'], $monthly['expense']);
        $diagnostics[] = [
            'key' => 'savings_rate',
            'label' => 'Savings Rate',
            'value' => $savings['value'].'%',
            'score' => $savings['score'],
            'recommendation' => $this->savingsRecommendation($savings['score']),
        ];

        // Emergency Fund
        $emergency = $this->computeEmergencyFund($liquidAssets, $monthly['expense']);
        $diagnostics[] = [
            'key' => 'emergency_fund',
            'label' => 'Emergency Fund',
            'value' => $emergency['value'].' months',
            'score' => $emergency['score'],
            'recommendation' => $this->emergencyRecommendation($emergency['value']),
        ];

        // Debt-to-Income
        $dti = $this->computeDebtToIncome($debtSummary['monthly_minimums'], $monthly['income']);
        $diagnostics[] = [
            'key' => 'debt_to_income',
            'label' => 'Debt-to-Income',
            'value' => $dti['value'].'%',
            'score' => $dti['score'],
            'recommendation' => $this->dtiRecommendation($dti['value']),
        ];

        // Goal Progress
        $goal = $this->computeGoalProgress($goalSummary['overall_progress']);
        $diagnostics[] = [
            'key' => 'goal_progress',
            'label' => 'Goal Progress',
            'value' => $goal['value'].'%',
            'score' => $goal['score'],
            'recommendation' => $this->goalRecommendation($goal['score']),
        ];

        return $diagnostics;
    }

    /* ── Tiered recommendation generators ── */

    private function savingsRecommendation(int $score): string
    {
        return match (true) {
            $score >= 80 => 'Excellent savings habit — you\'re building serious resilience.',
            $score >= 60 => 'Good discipline. Consider automating an extra 5% to savings.',
            $score >= 30 => 'Room for improvement — review your top expense category and trim discretionary spending.',
            default => 'Critical: your savings rate needs immediate attention. Start with a 30-day spending audit.',
        };
    }

    private function emergencyRecommendation(float $months): string
    {
        return match (true) {
            $months >= 6 => 'Your emergency fund covers 6+ months — excellent safety net.',
            $months >= 3 => 'You have a reasonable buffer. Aim for 6 months of expenses.',
            $months >= 1 => 'Your runway is thin. Prioritize building at least 3 months of expenses.',
            default => 'No meaningful emergency fund. Start a dedicated savings goal immediately.',
        };
    }

    private function dtiRecommendation(float $ratio): string
    {
        return match (true) {
            $ratio <= 10 => 'Minimal debt load — your cashflow is well protected.',
            $ratio <= 20 => 'Healthy debt level. Continue current repayment schedule.',
            $ratio <= 35 => 'Moderate debt. Consider accelerating payments on highest-interest obligations.',
            default => 'High debt-to-income ratio. Explore consolidation or aggressive payoff strategies.',
        };
    }

    private function goalRecommendation(int $score): string
    {
        return match (true) {
            $score >= 80 => 'Outstanding progress — your financial goals are nearly achieved.',
            $score >= 60 => 'Solid momentum. Small, consistent deposits will close the remaining gap.',
            $score >= 30 => 'Behind schedule. Consider reallocating discretionary budget toward your goals.',
            default => 'Goals need urgent attention. Review and prioritize your top financial target.',
        };
    }
}
