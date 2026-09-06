<?php

namespace App\Modules\Budget\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Budget\Models\Budget;
use App\Modules\Budget\Requests\StoreBudgetRequest;
use App\Modules\Budget\Services\BudgetService;
use App\Modules\Transaction\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BudgetController extends Controller
{
    public function __construct(
        private BudgetService $budgetService
    ) {}

    public function index(Request $request): Response
    {
        $month = $request->query('month');
        $overview = $this->budgetService->getMonthlyBudgetOverview(auth()->id(), $month);
        $categories = Category::userCategories(auth()->id())
            ->where(function ($q) {
                $q->where('type', 'expense')->orWhere('type', 'debit');
            })
            ->orderBy('name')
            ->get(['id', 'name', 'color', 'is_system']);

        return Inertia::render('Budgets/Index', [
            'overview' => $overview,
            'categories' => $categories,
            'customCategories' => Category::custom(auth()->id())->get(['id', 'name', 'type', 'color']),
        ]);
    }

    public function store(StoreBudgetRequest $request): RedirectResponse
    {
        Gate::authorize('create', Budget::class);

        $this->budgetService->setBudget($request->validated());

        return redirect()->back()
            ->with('success', 'Monthly category budget target saved successfully.');
    }

    public function destroy(Budget $budget): RedirectResponse
    {
        Gate::authorize('delete', $budget);

        $this->budgetService->deleteBudget($budget);

        return redirect()->back()
            ->with('success', 'Category budget target removed.');
    }
}
