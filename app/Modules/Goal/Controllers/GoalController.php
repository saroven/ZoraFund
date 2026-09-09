<?php

namespace App\Modules\Goal\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Requests\DepositGoalRequest;
use App\Modules\Goal\Requests\StoreGoalRequest;
use App\Modules\Goal\Requests\UpdateGoalRequest;
use App\Modules\Goal\Services\GoalService;
use Illuminate\Http\RedirectResponse;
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
            'accounts' => Account::where('user_id', auth()->id())
                ->active()->orderBy('name')->get(['id', 'name', 'balance']),
        ]);
    }

    public function store(StoreGoalRequest $request): RedirectResponse
    {
        Gate::authorize('create', Goal::class);

        $user = $request->user();
        $limit = $user->getEntitlementLimit('max_goals', 3);

        if ($limit !== -1 && $user->goals()->count() >= $limit) {
            $planName = $user->currentPlan()?->name ?? 'Free';

            return redirect()->back()
                ->with('error', "Your current plan ({$planName}) is limited to {$limit} savings goals. Please upgrade your subscription for unlimited goals.");
        }

        $this->goalService->create($request->validated());

        return redirect()->back()
            ->with('success', 'Goal created successfully.');
    }

    public function update(UpdateGoalRequest $request, Goal $goal): RedirectResponse
    {
        Gate::authorize('update', $goal);

        $this->goalService->update($goal, $request->validated());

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

    public function deposit(DepositGoalRequest $request, Goal $goal): RedirectResponse
    {
        Gate::authorize('update', $goal);

        $validated = $request->validated();
        $requested = (float) $validated['amount'];
        $gap = max(0, (float) $goal->target_amount - (float) $goal->current_amount);
        $applied = min($requested, $gap);

        $this->goalService->addDeposit($goal, $requested, $validated['account_id']);

        $message = $applied < $requested
            ? 'Deposit capped at the remaining target ('.number_format($applied).') and recorded successfully.'
            : 'Deposit added to goal successfully.';

        return redirect()->back()
            ->with('success', $message);
    }
}
