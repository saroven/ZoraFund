<?php

namespace App\Modules\Budget\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Budget\Models\Budget;
use App\Modules\Budget\Requests\StoreBudgetRequest;
use App\Modules\Budget\Resources\V1\BudgetResource;
use App\Modules\Budget\Services\BudgetService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

class BudgetApiController extends BaseApiController
{
    public function __construct(
        private BudgetService $budgetService
    ) {}

    /**
     * Get monthly budget overview with category allocations and actual spending.
     */
    public function index(Request $request): JsonResponse
    {
        $month = $request->query('month');
        $overview = $this->budgetService->getMonthlyBudgetOverview($request->user()->id, $month);

        return $this->respondSuccess($overview);
    }

    /**
     * Create or update a category budget for a specified month.
     */
    public function store(StoreBudgetRequest $request): JsonResponse
    {
        Gate::authorize('create', Budget::class);

        $budget = $this->budgetService->setBudget($request->validated());

        return $this->respondCreated(new BudgetResource($budget), 'Budget set successfully.');
    }

    /**
     * Delete a category budget.
     */
    public function destroy(Budget $budget): JsonResponse
    {
        Gate::authorize('delete', $budget);

        $this->budgetService->deleteBudget($budget);

        return $this->respondSuccess(null, 'Budget deleted successfully.');
    }
}
