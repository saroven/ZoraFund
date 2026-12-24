<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Services\SyncService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SyncApiController extends BaseApiController
{
    public function __construct(
        private SyncService $syncService
    ) {}

    /**
     * Delta sync: return every user-owned record created, updated, or deleted
     * since the caller's cursor. Pass an empty `since` to bootstrap the
     * caller's local store with the user's full lifetime of data.
     */
    public function delta(Request $request): JsonResponse
    {
        $since = $request->query('since');
        $delta = $this->syncService->getDelta($request->user(), $since);

        return $this->respondSuccess($delta, 'Sync delta retrieved successfully.');
    }

    /**
     * Apply a batch of mixed-entity mutations queued by an offline client.
     * Per-mutation results carry status: success, stale, not_found, validation_error.
     */
    public function batch(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'mutations' => ['required', 'array', 'min:1', 'max:100'],
            'mutations.*.client_id' => ['required', 'uuid'],
            'mutations.*.entity' => ['required', 'string', 'in:account,transaction,category,budget,goal,debt,contact,lending,recurring,insight,notification'],
            'mutations.*.action' => ['required', 'string', 'in:create,update,delete'],
            'mutations.*.entity_id' => ['required', 'uuid'],
            'mutations.*.client_updated_at' => ['required', 'date'],
            'mutations.*.payload' => ['required', 'array'],
        ]);

        $result = $this->syncService->batchApplyMutations(
            $request->user(),
            $validated['mutations']
        );

        return $this->respondSuccess($result, 'Batch mutations applied.');
    }
}
