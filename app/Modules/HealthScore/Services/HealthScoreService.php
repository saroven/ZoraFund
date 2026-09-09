<?php

namespace App\Modules\HealthScore\Services;

use App\Modules\Account\Services\AccountService;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Goal\Services\GoalService;
use App\Modules\HealthScore\Support\ScoreCalculators;
use App\Modules\Transaction\Services\TransactionService;

class HealthScoreService
{
    use ScoreCalculators;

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
        private DiagnosticsService $diagnosticsService,
    ) {}

    /**
     * Fetch raw financial data once — used by both getScore() and getDiagnostics().
     */
    private function fetchRawData(): array
    {
        $monthly = $this->transactionService->getMonthlyTotals();
        $debtSummary = $this->debtService->getSummary();
        $goalSummary = $this->goalService->getSummary();
        $liquidAssets = $this->accountService->getLiquidAssets();

        return [
            'monthly' => $monthly,
            'debtSummary' => $debtSummary,
            'goalSummary' => $goalSummary,
            'liquidAssets' => $liquidAssets,
        ];
    }

    public function getScore(): array
    {
        $raw = $this->fetchRawData();

        $savingsRate = $this->computeSavingsRate($raw['monthly']['income'], $raw['monthly']['expense']);
        $emergencyFund = $this->computeEmergencyFund($raw['liquidAssets'], $raw['monthly']['expense']);
        $debtToIncome = $this->computeDebtToIncome($raw['debtSummary']['monthly_minimums'], $raw['monthly']['income']);
        $goalProgress = $this->computeGoalProgress($raw['goalSummary']['overall_progress']);

        $scores = [
            'savings_rate' => $savingsRate['score'],
            'emergency_fund' => $emergencyFund['score'],
            'debt_to_income' => $debtToIncome['score'],
            'goal_progress' => $goalProgress['score'],
        ];
        $composite = $this->computeComposite($scores);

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

    /**
     * Compute the weighted composite score.
     * Keys must match WEIGHTS keys (string-keyed to avoid PHP float-key truncation).
     *
     * @param array<string, int> $scores factor_key => component score
     * @return int rounded composite score (0-100)
     */
    private function computeComposite(array $scores): int
    {
        $total = 0.0;
        foreach (self::WEIGHTS as $key => $weight) {
            $total += $weight * ($scores[$key] ?? 0);
        }
        return (int) round($total);
    }

    /**
     * Return detailed diagnostics.
     * Authorization is handled by the controller — this method stays pure.
     */
    public function getDiagnostics(): array
    {
        $raw = $this->fetchRawData();

        return $this->diagnosticsService->buildDiagnostics($raw);
    }
}
