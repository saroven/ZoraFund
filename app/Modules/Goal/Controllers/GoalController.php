<?php

namespace App\Modules\Goal\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Services\GoalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class GoalController extends Controller
{
    public function __construct(
        private GoalService $goalService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Goals/Index', [
            'goals' => $this->goalService->getAll(),
            'summary' => $this->goalService->getSummary(),
            'accounts' => \App\Modules\Account\Models\Account::where('user_id', auth()->id())
                ->active()->orderBy('name')->get(['id', 'name', 'balance']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Goal::class);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'target_amount' => ['required', 'numeric', 'min:1'],
            'current_amount' => ['nullable', 'numeric', 'min:0'],
            'target_date' => ['nullable', 'date', 'after:today'],
            'priority' => ['nullable', 'in:low,medium,high'],
        ]);

        $this->goalService->create($validated);

        return redirect()->back()
            ->with('success', 'Goal created successfully.');
    }

    public function update(Request $request, Goal $goal): RedirectResponse
    {
        Gate::authorize('update', $goal);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'target_amount' => ['sometimes', 'numeric', 'min:1'],
            'current_amount' => ['sometimes', 'numeric', 'min:0'],
            'target_date' => ['nullable', 'date'],
            'status' => ['nullable', 'in:active,completed,paused,cancelled'],
            'priority' => ['nullable', 'in:low,medium,high'],
        ]);

        $this->goalService->update($goal, $validated);

        return redirect()->back()
            ->with('success', 'Goal updated successfully.');
    }

    public function destroy(Goal $goal): RedirectResponse
    {
        Gate::authorize('delete', $goal);

        $this->goalService->delete($goal);

        return redirect()->back()
            ->with('success', 'Goal deleted successfully.');
    }

    public function deposit(Request $request, Goal $goal): RedirectResponse
    {
        Gate::authorize('update', $goal);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'account_id' => ['required', 'uuid', \Illuminate\Validation\Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ]);

        $requested = (float) $validated['amount'];
        $gap = max(0, (float) $goal->target_amount - (float) $goal->current_amount);
        $applied = min($requested, $gap);

        $this->goalService->addDeposit($goal, $requested, $validated['account_id']);

        $message = $applied < $requested
            ? 'Deposit capped at the remaining target (' . number_format($applied) . ') and recorded successfully.'
            : 'Deposit added to goal successfully.';

        return redirect()->back()
            ->with('success', $message);
    }
}
