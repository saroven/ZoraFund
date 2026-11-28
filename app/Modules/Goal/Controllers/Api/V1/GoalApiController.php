<?php

namespace App\Modules\Goal\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Requests\DepositGoalRequest;
use App\Modules\Goal\Requests\StoreGoalRequest;
use App\Modules\Goal\Requests\UpdateGoalRequest;
use App\Modules\Goal\Resources\V1\GoalResource;
use App\Modules\Goal\Services\GoalService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class GoalApiController extends BaseApiController
{
    public function __construct(
        private GoalService $goalService
    ) {}

    /**
     * List all financial savings goals for the user.
     */
    public function index(Request $request): JsonResponse
    {
        $goals = $this->goalService->getAll();

        return $this->respondSuccess([
            'goals' => GoalResource::collection($goals),
        ]);
    }

    /**
     * Create a new savings goal.
     */
    public function store(StoreGoalRequest $request): JsonResponse
    {
        // Mirror web plan-limit enforcement: without this, API (mobile)
        // clients bypass the max_goals subscription entitlement.
        $user = $request->user();
        $limit = $user->getEntitlementLimit('max_goals', 3);

        if ($limit !== -1 && $user->goals()->count() >= $limit) {
            $planName = $user->currentPlan()?->name ?? 'Free';

            return $this->respondForbidden(
                "Your current plan ({$planName}) is limited to {$limit} savings goals. Please upgrade your subscription for unlimited goals."
            );
        }

        $goal = $this->goalService->create($request->validated());

        return $this->respondCreated(new GoalResource($goal), 'Goal created successfully.');
    }

    /**
     * View goal details.
     */
    public function show(Goal $goal): JsonResponse
    {
        Gate::authorize('view', $goal);

        return $this->respondSuccess(new GoalResource($goal));
    }

    /**
     * Update an existing goal.
     */
    public function update(UpdateGoalRequest $request, Goal $goal): JsonResponse
    {
        Gate::authorize('update', $goal);

        $updated = $this->goalService->update($goal, $request->validated());

        return $this->respondSuccess(new GoalResource($updated), 'Goal updated successfully.');
    }

    /**
     * Delete a goal.
     */
    public function destroy(Goal $goal): JsonResponse
    {
        Gate::authorize('delete', $goal);

        $this->goalService->delete($goal);

        return $this->respondSuccess(null, 'Goal deleted successfully.');
    }

    /**
     * Deposit funds from an account into a savings goal.
     */
    public function deposit(DepositGoalRequest $request, Goal $goal): JsonResponse
    {
        Gate::authorize('update', $goal);

        $validated = $request->validated();
        $updated = $this->goalService->addDeposit(
            $goal,
            (float) $validated['amount'],
            $validated['account_id'] ?? null
        );

        return $this->respondSuccess(new GoalResource($updated), 'Deposit recorded successfully.');
    }

    /**
     * Withdraw saved funds from a savings goal.
     */
    public function withdraw(\Illuminate\Http\Request $request, Goal $goal): JsonResponse
    {
        Gate::authorize('update', $goal);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'account_id' => ['nullable', 'uuid'],
        ]);

        $updated = $this->goalService->withdraw(
            $goal,
            (float) $validated['amount'],
            $validated['account_id'] ?? null
        );

        return $this->respondSuccess(new GoalResource($updated), 'Withdrawal recorded successfully.');
    }
}
