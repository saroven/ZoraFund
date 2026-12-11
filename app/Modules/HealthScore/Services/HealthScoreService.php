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
     * Trailing 30-day window; $userId threaded for queued jobs.
     */
    public function fetchRawData(?string $userId = null): array
    {
        $effectiveUserId = $userId ?? auth()->id();
        $from = now()->subDays(30)->toDateString();
        $to = now()->toDateString();

        $monthly = $this->transactionService->getMonthlyTotals(null, null, $effectiveUserId, $from, $to);
        $debtSummary = $this->debtService->getSummary($effectiveUserId);
        $goalSummary = $this->goalService->getSummary($effectiveUserId);
        $liquidAssets = $this->accountService->getLiquidAssets($effectiveUserId);

        return [
            'monthly' => $monthly,
            'debtSummary' => $debtSummary,
            'goalSummary' => $goalSummary,
            'liquidAssets' => $liquidAssets,
        ];
    }

    /**
     * Check if the raw data contains enough user activity to calculate a meaningful score.
     */
    public function hasFinancialData(array $raw): bool
    {
        return ($raw['monthly']['income'] ?? 0) > 0
            || ($raw['monthly']['expense'] ?? 0) > 0
            || ($raw['liquidAssets'] ?? 0) > 0
            || ($raw['debtSummary']['total_debts'] ?? 0) > 0
            || ($raw['debtSummary']['total_liabilities'] ?? 0) > 0
            || ($raw['goalSummary']['total'] ?? 0) > 0;
    }

    public function getScore(?User $user = null): array
    {
        $targetUser = $user ?? auth()->user();
        $raw = $this->fetchRawData($targetUser?->id);

        if (! $this->hasFinancialData($raw)) {
            $result = [
                'composite' => 0,
                'grade' => 'unrated',
                'has_data' => false,
                'subs' => [
                    'savings_rate' => ['value' => 0, 'score' => 0, 'label' => 'Awaiting data'],
                    'emergency_fund' => ['value' => 0, 'score' => 0, 'label' => 'Awaiting data'],
                    'debt_to_income' => ['value' => 0, 'score' => 0, 'label' => 'Awaiting data'],
                    'goal_progress' => ['value' => 0, 'score' => 0, 'label' => 'Awaiting data'],
                ],
                'delta' => ['points' => 0, 'direction' => 'same'],
                'history' => [],
            ];

            if ($targetUser) {
                $result['history'] = $this->getHistory($targetUser, 30);
                if (! empty($result['history'])) {
                    $result['delta'] = $this->getDelta($targetUser, 0);
                }
            }

            return $result;
        }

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
            'has_data' => true,
            'subs' => [
                'savings_rate' => $savingsRate,
                'emergency_fund' => $emergencyFund,
                'debt_to_income' => $debtToIncome,
                'goal_progress' => $goalProgress,
            ],
            'delta' => ['points' => 0, 'direction' => 'same'],
            'history' => [],
        ];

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
        $raw = $this->fetchRawData($user->id);

        if (! $this->hasFinancialData($raw)) {
            $composite = 0;
            $grade = 'unrated';
            $savingsRate = ['score' => 0];
            $emergencyFund = ['score' => 0];
            $debtToIncome = ['score' => 0];
            $goalProgress = ['score' => 0];
        } else {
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
        }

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
    public function getDiagnostics(?string $userId = null): array
    {
        $raw = $this->fetchRawData($userId);

        if (! $this->hasFinancialData($raw)) {
            return [
                [
                    'key' => 'savings_rate',
                    'label' => 'Savings Rate',
                    'value' => 'No records',
                    'score' => 0,
                    'recommendation' => 'Awaiting income and expense records to evaluate your savings habit.',
                ],
                [
                    'key' => 'emergency_fund',
                    'label' => 'Emergency Fund',
                    'value' => 'No records',
                    'score' => 0,
                    'recommendation' => 'Awaiting account balances to calculate your runway buffer.',
                ],
                [
                    'key' => 'debt_to_income',
                    'label' => 'Debt-to-Income',
                    'value' => 'No records',
                    'score' => 0,
                    'recommendation' => 'Awaiting income and liability details to calculate your debt load.',
                ],
                [
                    'key' => 'goal_progress',
                    'label' => 'Goal Progress',
                    'value' => 'No records',
                    'score' => 0,
                    'recommendation' => 'Create your first financial target to track progress here.',
                ],
            ];
        }

        return $this->diagnosticsService->buildDiagnostics($raw);
    }
}
