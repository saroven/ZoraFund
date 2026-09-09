<?php

namespace App\Modules\HealthScore\Services;

use App\Models\User;
use App\Modules\Account\Services\AccountService;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Goal\Services\GoalService;
use App\Modules\HealthScore\Models\HealthScoreSnapshot;
use App\Modules\HealthScore\Support\ScoreCalculators;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Support\Carbon;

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

    public function getScore(?User $user = null): array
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

        $result = [
            'composite' => $composite,
            'grade' => $grade,
            'subs' => [
                'savings_rate' => $savingsRate,
                'emergency_fund' => $emergencyFund,
                'debt_to_income' => $debtToIncome,
                'goal_progress' => $goalProgress,
            ],
            'delta' => ['points' => 0, 'direction' => 'same'],
            'history' => [],
        ];

        $targetUser = $user ?? auth()->user();
        if ($targetUser) {
            $today = now()->format('Y-m-d');
            $exists = HealthScoreSnapshot::withoutGlobalScopes()
                ->where('user_id', $targetUser->id)
                ->where('period_type', 'daily')
                ->where(function ($q) use ($today) {
                    $q->where('snapshot_date', $today)
                        ->orWhere('snapshot_date', $today.' 00:00:00');
                })
                ->exists();

            if (! $exists) {
                $this->recordSnapshot($targetUser);
            }

            $result['delta'] = $this->getDelta($targetUser, $composite);
            $result['history'] = $this->getHistory($targetUser, 30);
        }

        return $result;
    }

    /**
     * Record a snapshot of the user's current health score.
     */
    public function recordSnapshot(User $user, ?Carbon $date = null, string $periodType = 'daily'): HealthScoreSnapshot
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

        $snapshotDate = $date ? $date->format('Y-m-d') : now()->format('Y-m-d');

        $snapshot = HealthScoreSnapshot::withoutGlobalScopes()
            ->where('user_id', $user->id)
            ->where('period_type', $periodType)
            ->where(function ($q) use ($snapshotDate) {
                $q->where('snapshot_date', $snapshotDate)
                    ->orWhere('snapshot_date', $snapshotDate.' 00:00:00');
            })
            ->first();

        $attributes = [
            'score' => $composite,
            'grade' => $grade,
            'savings_rate_score' => $savingsRate['score'],
            'emergency_fund_score' => $emergencyFund['score'],
            'debt_to_income_score' => $debtToIncome['score'],
            'goal_progress_score' => $goalProgress['score'],
            'snapshot_date' => $snapshotDate,
        ];

        if ($snapshot) {
            $snapshot->update($attributes);

            return $snapshot;
        }

        return HealthScoreSnapshot::withoutGlobalScopes()->create(array_merge([
            'user_id' => $user->id,
            'period_type' => $periodType,
        ], $attributes));
    }

    /**
     * Get historical snapshots for trend analysis.
     */
    public function getHistory(User $user, int $days = 30): array
    {
        return HealthScoreSnapshot::withoutGlobalScopes()
            ->where('user_id', $user->id)
            ->where('snapshot_date', '>=', now()->subDays($days)->format('Y-m-d'))
            ->orderBy('snapshot_date', 'asc')
            ->get()
            ->map(fn ($item) => [
                'date' => (string) $item->snapshot_date,
                'score' => $item->score,
                'grade' => $item->grade,
            ])
            ->toArray();
    }

    /**
     * Calculate net score delta vs previous recorded snapshot.
     */
    public function getDelta(User $user, int $currentScore): array
    {
        $previous = HealthScoreSnapshot::withoutGlobalScopes()
            ->where('user_id', $user->id)
            ->where('snapshot_date', '<', now()->format('Y-m-d'))
            ->orderBy('snapshot_date', 'desc')
            ->first();

        if (! $previous) {
            return ['points' => 0, 'direction' => 'same'];
        }

        $diff = $currentScore - $previous->score;

        return [
            'points' => abs($diff),
            'direction' => $diff > 0 ? 'up' : ($diff < 0 ? 'down' : 'same'),
        ];
    }

    /**
     * Compute the weighted composite score.
     * Keys must match WEIGHTS keys (string-keyed to avoid PHP float-key truncation).
     *
     * @param  array<string, int>  $scores  factor_key => component score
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
