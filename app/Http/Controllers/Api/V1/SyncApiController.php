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
     * Delta sync: Return all records created, updated, or deleted since a timestamp.
     */
    public function delta(Request $request): JsonResponse
    {
        $since = $request->query('since');
        $delta = $this->syncService->getDelta($request->user(), $since);

        return $this->respondSuccess($delta, 'Sync delta retrieved successfully.');
    }

    /**
     * Offline batch mutations: Atomically sync transactions recorded while offline.
     */
    public function batch(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'transactions' => ['required', 'array', 'min:1', 'max:50'],
            'transactions.*.account_id' => ['required', 'uuid'],
            'transactions.*.to_account_id' => ['nullable', 'uuid'],
            'transactions.*.category_id' => ['nullable', 'uuid'],
            'transactions.*.type' => ['required', 'in:credit,debit,transfer'],
            'transactions.*.amount' => ['required', 'numeric', 'min:0.01'],
            'transactions.*.transaction_date' => ['required', 'date'],
            'transactions.*.description' => ['nullable', 'string', 'max:500'],
            'transactions.*.payee' => ['nullable', 'string', 'max:255'],
            'transactions.*.reference' => ['nullable', 'string', 'max:255'],
        ]);

        $result = $this->syncService->batchUploadTransactions($request->user(), $validated['transactions']);

        return $this->respondSuccess($result, 'Offline transactions synced successfully.');
    }
}
