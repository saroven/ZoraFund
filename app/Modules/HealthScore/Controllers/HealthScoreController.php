<?php

namespace App\Modules\HealthScore\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\HealthScore\Services\HealthScoreService;
use App\Traits\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HealthScoreController extends Controller
{
    use ApiResponse;

    public function __construct(
        private HealthScoreService $healthScoreService,
    ) {}

    /**
     * GET /api/health-score
     * Returns composite score, grade, sub-scores, delta, and history.
     */
    public function score(): JsonResponse
    {
        return $this->respondSuccess($this->healthScoreService->getScore());
    }

    /**
     * GET /api/health-score/diagnostics
     * Returns detailed diagnostics — guarded by health_diagnostics_enabled entitlement.
     */
    public function diagnostics(): JsonResponse
    {
        if (! auth()->user()->canUseFeature('health_diagnostics_enabled')) {
            return $this->respondForbidden('Diagnostics not available on your current plan.');
        }

        $user = auth()->user();
        $raw = $this->healthScoreService->fetchRawData($user?->id);
        $score = $this->healthScoreService->getScore($user);

        return $this->respondSuccess([
            'has_data' => $this->healthScoreService->hasFinancialData($raw),
            'composite' => $score['composite'] ?? 0,
            'grade' => $score['grade'] ?? 'unrated',
            'delta' => $score['delta'] ?? ['points' => 0, 'direction' => 'same'],
            'history' => $score['history'] ?? [],
            'diagnostics' => $this->healthScoreService->getDiagnostics($user?->id),
        ]);
    }

    /**
     * GET /api/health-score/history
     * Returns historical health score snapshots for custom date ranges.
     */
    public function history(Request $request): JsonResponse
    {
        $days = (int) $request->query('days', 30);
        $user = auth()->user();

        return $this->respondSuccess([
            'history' => $this->healthScoreService->getHistory($user, $days),
            'delta' => $this->healthScoreService->getDelta($user, $this->healthScoreService->getScore($user)['composite']),
        ]);
    }
}
