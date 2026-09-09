<?php

namespace App\Modules\Insight\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Insight\Models\Insight;
use App\Modules\Insight\Resources\V1\InsightResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class InsightApiController extends BaseApiController
{
    /**
     * List all active financial insights for the user.
     */
    public function index(Request $request): JsonResponse
    {
        $insights = $request->user()->insights()
            ->active()
            ->orderBy('is_read')
            ->orderByRaw("CASE severity WHEN 'critical' THEN 0 WHEN 'warning' THEN 1 ELSE 2 END")
            ->orderBy('created_at', 'desc')
            ->get();

        return $this->respondSuccess([
            'insights' => InsightResource::collection($insights),
            'summary' => [
                'total' => $insights->count(),
                'unread' => $insights->where('is_read', false)->count(),
                'critical' => $insights->where('severity', 'critical')->count(),
                'warning' => $insights->where('severity', 'warning')->count(),
                'info' => $insights->where('severity', 'info')->count(),
            ],
        ]);
    }

    /**
     * Mark an insight as read.
     */
    public function markAsRead(Insight $insight): JsonResponse
    {
        Gate::authorize('update', $insight);

        $insight->markAsRead();

        return $this->respondSuccess(new InsightResource($insight->fresh()), 'Insight marked as read.');
    }

    /**
     * Mark all active insights as read.
     */
    public function markAllAsRead(Request $request): JsonResponse
    {
        Insight::where('user_id', $request->user()->id)
            ->active()
            ->unread()
            ->update(['is_read' => true]);

        return $this->respondSuccess(null, 'All insights marked as read.');
    }

    /**
     * Dismiss an insight.
     */
    public function destroy(Insight $insight): JsonResponse
    {
        Gate::authorize('delete', $insight);

        $insight->delete();

        return $this->respondSuccess(null, 'Insight dismissed.');
    }
}
