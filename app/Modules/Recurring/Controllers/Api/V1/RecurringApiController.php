<?php

namespace App\Modules\Recurring\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Requests\SettleRecurringTransactionRequest;
use App\Modules\Recurring\Requests\StoreRecurringTransactionRequest;
use App\Modules\Recurring\Requests\UpdateRecurringTransactionRequest;
use App\Modules\Recurring\Resources\V1\RecurringResource;
use App\Modules\Recurring\Services\RecurringTransactionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class RecurringApiController extends BaseApiController
{
    public function __construct(
        private RecurringTransactionService $recurringService
    ) {}

    /**
     * List all recurring schedules and summary metrics.
     */
    public function index(Request $request): JsonResponse
    {
        $recurring = $this->recurringService->getAll();
        $summary = $this->recurringService->getSummary();
        $upcoming = $this->recurringService->getUpcoming(5);

        return $this->respondSuccess([
            'recurring' => RecurringResource::collection($recurring),
            'upcoming' => RecurringResource::collection($upcoming),
            'summary' => $summary,
        ]);
    }

    /**
     * Create a recurring transaction schedule.
     */
    public function store(StoreRecurringTransactionRequest $request): JsonResponse
    {
        Gate::authorize('create', RecurringTransaction::class);

        $recurring = $this->recurringService->create($request->validated());

        return $this->respondCreated(new RecurringResource($recurring), 'Recurring schedule created successfully.');
    }

    /**
     * View recurring schedule details.
     */
    public function show(RecurringTransaction $recurring): JsonResponse
    {
        Gate::authorize('view', $recurring);

        return $this->respondSuccess(new RecurringResource($recurring->load(['account', 'toAccount', 'category'])));
    }

    /**
     * Update a recurring schedule.
     */
    public function update(UpdateRecurringTransactionRequest $request, RecurringTransaction $recurring): JsonResponse
    {
        Gate::authorize('update', $recurring);

        $updated = $this->recurringService->update($recurring, $request->validated());

        return $this->respondSuccess(new RecurringResource($updated), 'Recurring schedule updated successfully.');
    }

    /**
     * Delete a recurring schedule.
     */
    public function destroy(RecurringTransaction $recurring): JsonResponse
    {
        Gate::authorize('delete', $recurring);

        $this->recurringService->delete($recurring);

        return $this->respondSuccess(null, 'Recurring schedule deleted successfully.');
    }

    /**
     * Pause or resume a recurring schedule.
     */
    public function toggle(RecurringTransaction $recurring): JsonResponse
    {
        Gate::authorize('update', $recurring);

        $this->recurringService->toggleStatus($recurring);

        return $this->respondSuccess(new RecurringResource($recurring->fresh()), 'Schedule status updated.');
    }

    /**
     * Settle the upcoming occurrence manually.
     */
    public function settle(SettleRecurringTransactionRequest $request, RecurringTransaction $recurring): JsonResponse
    {
        Gate::authorize('update', $recurring);

        $settled = $this->recurringService->settle($recurring, $request->validated());

        return $this->respondSuccess(new RecurringResource($settled), 'Recurring item settled successfully.');
    }
}
