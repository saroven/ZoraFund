<?php

namespace App\Modules\Report\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Snapshot\Services\SnapshotService;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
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
        // GET index must never 422/redirect-loop on bad query: whitelist manually.
        $rawTimeframe = (string) $request->get('timeframe', '6m');
        $timeframe = in_array($rawTimeframe, ['1m', '3m', '6m', '1y'], true) ? $rawTimeframe : '6m';

        $months = match ($timeframe) {
            '1m' => 1,
            '3m' => 3,
            '6m' => 6,
            '1y' => 12,
            default => 6,
        };

        // Single source of truth: timeframe drives ALL widgets.
        // Explicit date_from/date_to only win when timeframe is absent and both parse.
        $dateFrom = null;
        $dateTo = null;
        if (! $request->has('timeframe')) {
            try {
                $from = $request->get('date_from');
                $to = $request->get('date_to');
                if ($from && $to) {
                    $fromCarbon = Carbon::parse($from);
                    $toCarbon = Carbon::parse($to);
                    if ($toCarbon->gte($fromCarbon)) {
                        $dateFrom = $fromCarbon->toDateString();
                        $dateTo = $toCarbon->toDateString();
                    }
                }
            } catch (\Throwable $e) {
                $dateFrom = null;
                $dateTo = null;
            }
        }
        if ($dateFrom === null || $dateTo === null) {
            // Month boundaries in the viewer's timezone (server UTC otherwise
            // misattributes late-night Asia/Dhaka transactions to next month).
            $tz = auth()->user()->timezone ?? config('app.timezone');
            $now = Carbon::now($tz);
            $dateTo = $now->copy()->endOfMonth()->toDateString();
            $dateFrom = $now->copy()->subMonths($months - 1)->startOfMonth()->toDateString();
        }

        return Inertia::render('Reports/Index', [
            'categoryBreakdown' => $this->transactionService->getCategoryBreakdown($dateFrom, $dateTo),
            'monthlyTrend' => $this->transactionService->getMonthlyTrend($months, $dateFrom, $dateTo),
            'growthTrend' => $this->snapshotService->getGrowthTrend($months, auth()->id(), $dateFrom, $dateTo),
            'reportExportsEnabled' => auth()->user()->canUseFeature('report_exports_enabled'),
            'filters' => [
                'date_from' => $dateFrom,
                'date_to' => $dateTo,
                'timeframe' => $timeframe,
            ],
        ]);
    }
}
