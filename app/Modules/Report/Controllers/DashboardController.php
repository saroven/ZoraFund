<?php

namespace App\Modules\Report\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Services\AccountService;
use App\Modules\Transaction\Services\TransactionService;
use App\Modules\Snapshot\Services\SnapshotService;
use App\Modules\Goal\Services\GoalService;
use App\Modules\Insight\Models\Insight;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __construct(
        private AccountService $accountService,
        private TransactionService $transactionService,
        private SnapshotService $snapshotService,
        private GoalService $goalService,
    ) {}

    public function __invoke(): Response
    {
        return Inertia::render('Dashboard', [
            'netWorth' => $this->accountService->getNetWorth(),
            'accountsSummary' => $this->accountService->getSummaryByType(),
            'monthlyTotals' => $this->transactionService->getMonthlyTotals(),
            'categoryBreakdown' => $this->transactionService->getCategoryBreakdown(),
            'recentTransactions' => $this->transactionService->getRecent(8),
            'monthlyTrend' => $this->transactionService->getMonthlyTrend(6),
            'growthTrend' => $this->snapshotService->getGrowthTrend(6),
            'goalsSummary' => $this->goalService->getSummary(),
            'unreadInsights' => Insight::unread()->active()->latest()->limit(5)->get(),
        ]);
    }
}
