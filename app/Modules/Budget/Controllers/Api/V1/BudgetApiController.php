<?php

namespace App\Modules\Budget\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Budget\Models\Budget;
use App\Modules\Budget\Requests\StoreBudgetRequest;
use App\Modules\Budget\Resources\V1\BudgetResource;
use App\Modules\Budget\Services\BudgetService;
use App\Modules\Transaction\Models\Category;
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

        $user = $request->user();
        $limit = $user->getEntitlementLimit('max_budgets', 2);

        if ($limit !== -1) {
            $month = $request->input('month', now()->format('Y-m'));
            $existsForCategory = Budget::where('user_id', $user->id)
                ->where('category_id', $request->input('category_id'))
                ->where('month', $month)
                ->exists();
            $currentCount = Budget::where('user_id', $user->id)->where('month', $month)->count();

            if (! $existsForCategory && $currentCount >= $limit) {
                $planName = $user->currentPlan()?->name ?? 'Free';

                return $this->respondForbidden(
                    "Your current plan ({$planName}) is limited to {$limit} budget targets per month. Please upgrade your subscription for unlimited budgets."
                );
            }
        }

        $budget = $this->budgetService->setBudget($request->validated());

        return $this->respondCreated(new BudgetResource($budget), 'Budget set successfully.');
    }

    /**
     * View detailed category budget performance by Budget ID or Category ID.
     */
    public function show(Request $request, string $id): JsonResponse
    {
        $userId = $request->user()->id;

        // Check if $id is an existing Budget
        $budget = Budget::find($id);
        if ($budget) {
            Gate::authorize('view', $budget);
            $month = $request->query('month') ?? $budget->month;
            $detail = $this->budgetService->getCategoryBudgetDetail(
                $userId,
                $budget->category_id,
                $month
            );

            return $this->respondSuccess($detail);
        }

        // Otherwise check if $id is a Category
        $category = Category::userCategories($userId)->find($id);
        if ($category) {
            $month = $request->query('month');
            $detail = $this->budgetService->getCategoryBudgetDetail(
                $userId,
                $category->id,
                $month
            );

            return $this->respondSuccess($detail);
        }

        return $this->respondNotFound('Budget or category record not found.');
    }

    /**
     * View detailed category budget performance by Category ID directly.
     */
    public function showByCategory(Request $request, string $categoryId): JsonResponse
    {
        $userId = $request->user()->id;
        $category = Category::userCategories($userId)->findOrFail($categoryId);

        $month = $request->query('month');
        $detail = $this->budgetService->getCategoryBudgetDetail(
            $userId,
            $category->id,
            $month
        );

        return $this->respondSuccess($detail);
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
