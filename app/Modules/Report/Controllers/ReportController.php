<?php

namespace App\Modules\Report\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Transaction\Services\TransactionService;
use App\Modules\Snapshot\Services\SnapshotService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    public function __construct(
        private TransactionService $transactionService,
        private SnapshotService $snapshotService,
    ) {}

    public function index(Request $request): Response
    {
        $dateFrom = $request->get('date_from', now()->startOfMonth()->toDateString());
        $dateTo = $request->get('date_to', now()->endOfMonth()->toDateString());

        return Inertia::render('Reports/Index', [
            'categoryBreakdown' => $this->transactionService->getCategoryBreakdown($dateFrom, $dateTo),
            'monthlyTrend' => $this->transactionService->getMonthlyTrend(12),
            'growthTrend' => $this->snapshotService->getGrowthTrend(12),
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
            ],
        ]);
    }
}
