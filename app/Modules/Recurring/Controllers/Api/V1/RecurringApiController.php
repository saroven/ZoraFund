<?php

namespace App\Modules\Recurring\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Requests\SettleRecurringTransactionRequest;
use App\Modules\Recurring\Requests\StoreRecurringTransactionRequest;
use App\Modules\Recurring\Requests\UpdateRecurringTransactionRequest;
use App\Modules\Recurring\Resources\V1\RecurringResource;
use App\Modules\Recurring\Services\RecurringTransactionService;
use App\Modules\Transaction\Models\Transaction;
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

        $user = $request->user();
        $limit = $user->getEntitlementLimit('max_recurring', 5);

        if ($limit !== -1 && RecurringTransaction::where('user_id', $user->id)->where('status', 'active')->count() >= $limit) {
            $planName = $user->currentPlan()?->name ?? 'Free';

            return $this->respondForbidden(
                "Your current plan ({$planName}) is limited to {$limit} active recurring schedules. Please upgrade your subscription for unlimited recurring schedules."
            );
        }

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

    /**
     * Get settlement history audit trail for a recurring schedule.
     */
    public function history(RecurringTransaction $recurring): JsonResponse
    {
        Gate::authorize('view', $recurring);

        $transactions = Transaction::where('user_id', auth()->id())
            ->where(function ($q) use ($recurring) {
                $q->whereJsonContains('metadata->recurring_transaction_id', $recurring->id)
                    ->orWhere('reference', 'like', "REC-{$recurring->id}-%");
            })
            ->with(['account:id,name,type', 'toAccount:id,name,type', 'category:id,name,color'])
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc')
            ->get();

        return $this->respondSuccess([
            'schedule' => [
                'id' => $recurring->id,
                'name' => $recurring->name,
                'type' => $recurring->type,
                'amount' => (float) $recurring->amount,
                'frequency' => $recurring->frequency,
                'cycles_completed' => $recurring->cycles_completed,
                'total_cycles' => $recurring->total_cycles,
                'last_paid_date' => $recurring->last_paid_date?->toDateString(),
                'next_due_date' => $recurring->next_due_date?->toDateString(),
                'status' => $recurring->status,
            ],
            'transactions' => $transactions,
        ]);
    }

    /**
     * Subscription audit: annual burn per active expense schedule.
     */
    public function audit(): JsonResponse
    {
        return $this->respondSuccess($this->recurringService->getAudit());
    }

    /**
     * Batch pause all stale subscription schedules.
     */
    public function pauseStale(): JsonResponse
    {
        $count = $this->recurringService->pauseStale();

        return $this->respondSuccess([
            'paused_count' => $count,
        ], "Successfully paused {$count} stale subscription(s).");
    }
}
