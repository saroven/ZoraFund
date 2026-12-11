<?php

namespace App\Modules\Report\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Report\Services\FinancialReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportApiController extends BaseApiController
{
    public function __construct(
        private FinancialReportService $reportService
    ) {}

    /**
     * Get Statement of Financial Position for mobile client.
     */
    public function financialPosition(Request $request): JsonResponse
    {
        $data = $this->reportService->getFinancialPosition($request->user()->id);

        return $this->respondSuccess($data);
    }

    /**
     * Get NBR IT-10B Wealth Statement data for mobile client.
     */
    public function taxValuation(Request $request): JsonResponse
    {
        $taxYear = $request->get('tax_year');
        $data = $this->reportService->getTaxValuation($taxYear, $request->user()->id);

        return $this->respondSuccess($data);
    }

    /**
     * Export transactions CSV for mobile sharing/saving.
     */
    public function exportTransactions(Request $request): StreamedResponse|JsonResponse
    {
        if (! $request->user()->canUseFeature('report_exports_enabled')) {
            $planName = $request->user()->currentPlan()?->name ?? 'Free';

            return $this->respondForbidden(
                "Your current plan ({$planName}) does not include PDF/CSV report exports. Please upgrade to Pro for unlimited exports."
            );
        }

        $dateFrom = $request->get('date_from');
        $dateTo = $request->get('date_to');
        $taxYear = $request->get('tax_year');

        if ($taxYear && preg_match('/^(\d{4})-(\d{4})$/', (string) $taxYear, $matches)) {
            $dateFrom = "{$matches[1]}-07-01";
            $dateTo = "{$matches[2]}-06-30";
        } elseif ($taxYear && preg_match('/^\d{4}$/', (string) $taxYear)) {
            $dateFrom = "{$taxYear}-01-01";
            $dateTo = "{$taxYear}-12-31";
        }

        return $this->reportService->streamTransactionsCsv($dateFrom, $dateTo, $request->user()->id);
    }
}
