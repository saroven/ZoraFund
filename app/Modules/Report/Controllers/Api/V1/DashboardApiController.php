<?php

namespace App\Modules\Report\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Account\Services\AccountService;
use App\Modules\Debt\Resources\V1\DebtResource;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Goal\Resources\V1\GoalResource;
use App\Modules\Goal\Services\GoalService;
use App\Modules\HealthScore\Services\HealthScoreService;
use App\Modules\Insight\Models\Insight;
use App\Modules\Recurring\Resources\V1\RecurringResource;
use App\Modules\Recurring\Services\RecurringTransactionService;
use App\Modules\Transaction\Resources\V1\TransactionResource;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardApiController extends BaseApiController
{
    public function __construct(
        private AccountService $accountService,
        private TransactionService $transactionService,
        private GoalService $goalService,
        private DebtService $debtService,
        private RecurringTransactionService $recurringService,
        private HealthScoreService $healthScoreService,
    ) {}

    /**
     * Get aggregated home dashboard data for mobile clients in a single roundtrip.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $recentTransactions = $this->transactionService->getRecent(5, $userId);
        $activeGoals = $this->goalService->getAll()->where('status', 'active')->take(3);
        $upcomingRecurring = $this->recurringService->getUpcoming(3);
        $upcomingDebts = $this->debtService->getUpcoming(3);
        $healthScore = $this->healthScoreService->getScore($request->user());

        return $this->respondSuccess([
            'net_worth' => round($this->accountService->getNetWorth(), 2),
            'liquid_assets' => round($this->accountService->getLiquidAssets(), 2),
            'monthly_totals' => $this->transactionService->getMonthlyTotals(null, null, $userId),
            'recent_transactions' => TransactionResource::collection($recentTransactions),
            'goals_summary' => $this->goalService->getSummary(),
            'active_goals' => GoalResource::collection($activeGoals),
            'debt_summary' => $this->debtService->getSummary(),
            'upcoming_recurring' => RecurringResource::collection($upcomingRecurring),
            'upcoming_debts' => DebtResource::collection($upcomingDebts),
            'category_breakdown' => $this->transactionService->getCategoryBreakdown(null, null, $userId)->values()->all(),
            'monthly_trend' => $this->transactionService->getMonthlyTrend(6, null, null, $userId)->values()->all(),
            'health_score' => [
                'score' => $healthScore['composite'] ?? 0,
                'composite' => $healthScore['composite'] ?? 0,
                'grade' => $healthScore['grade'] ?? 'unrated',
                'has_data' => $healthScore['has_data'] ?? false,
                'status' => $healthScore['grade'] ?? 'unrated',
            ],
            'unread_insights_count' => Insight::where('user_id', $userId)->unread()->active()->count(),
            'unread_notifications_count' => $request->user()->unreadNotifications()->count(),
        ]);
    }
}
