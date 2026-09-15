<?php

namespace App\Modules\Report\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Services\AccountService;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Forecast\Services\CashflowForecastService;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Services\GoalService;
use App\Modules\HealthScore\Services\HealthScoreService;
use App\Modules\Insight\Models\Insight;
use App\Modules\Recurring\Services\RecurringTransactionService;
use App\Modules\Snapshot\Services\SnapshotService;
use App\Modules\Transaction\Services\TransactionService;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private AccountService $accountService,
        private TransactionService $transactionService,
        private SnapshotService $snapshotService,
        private GoalService $goalService,
        private DebtService $debtService,
        private RecurringTransactionService $recurringService,
        private HealthScoreService $healthScoreService,
        private CashflowForecastService $forecastService,
    ) {}

    public function __invoke(): Response
    {
        $userId = auth()->id();

        return Inertia::render('Dashboard', [
            'netWorth' => $this->accountService->getNetWorth(),
            'accountsSummary' => $this->accountService->getSummaryByType(),
            'monthlyTotals' => $this->transactionService->getMonthlyTotals(null, null, $userId),
            'categoryBreakdown' => $this->transactionService->getCategoryBreakdown(null, null, $userId),
            'recentTransactions' => $this->transactionService->getRecent(8, $userId),
            'monthlyTrend' => $this->transactionService->getMonthlyTrend(6, null, null, $userId),
            'growthTrend' => $this->snapshotService->getGrowthTrend(6),
            'goalsSummary' => $this->goalService->getSummary(),
            'debtSummary' => $this->debtService->getSummary(),
            'recentDebts' => Debt::where('user_id', auth()->id())->active()->latest()->limit(3)->get(),
            'recentGoals' => Goal::where('user_id', auth()->id())->active()->latest()->limit(3)->get(),
            'unreadInsights' => Insight::unread()->active()->latest()->limit(5)->get(),
            'upcomingRecurring' => $this->recurringService->getUpcoming(5),
            'upcomingDebts' => $this->debtService->getUpcoming(5),
            'recurringSummary' => $this->recurringService->getSummary(),
            'accounts' => Account::where('user_id', auth()->id())->where('is_active', true)->orderBy('name')->get(['id', 'name', 'type', 'balance', 'currency']),
            'healthScore' => $this->healthScoreService->getScore(),
            'healthDiagnosticsEnabled' => auth()->user()->canUseFeature('health_diagnostics_enabled'),
            'netWorthBreakdown' => $this->accountService->getNetWorthBreakdown(),
            'forecast' => $this->forecastService->getForecast(),
        ]);
    }
}
