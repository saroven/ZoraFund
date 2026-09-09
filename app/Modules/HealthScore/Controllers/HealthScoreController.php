<?php

namespace App\Modules\HealthScore\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\HealthScore\Services\HealthScoreService;
use Illuminate\Http\JsonResponse;

class HealthScoreController extends Controller
{
    public function __construct(
        private HealthScoreService $healthScoreService,
    ) {}

    /**
     * GET /api/health-score
     * Returns composite score, grade, and sub-scores.
     */
    public function score(): JsonResponse
    {
        return response()->json($this->healthScoreService->getScore());
    }

    /**
     * GET /api/health-score/diagnostics
     * Returns detailed diagnostics — guarded by health_diagnostics_enabled entitlement.
     */
    public function diagnostics(): JsonResponse
    {
        if (! auth()->user()->canUseFeature('health_diagnostics_enabled')) {
            abort(403, 'Diagnostics not available on your current plan.');
        }

        return response()->json([
            'diagnostics' => $this->healthScoreService->getDiagnostics(),
        ]);
    }
}
