<?php

namespace App\Modules\Billing\Controllers;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Modules\Billing\Models\SubscriptionPlan;
use App\Modules\Billing\Services\SubscriptionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SubscriptionController extends Controller
{
    public function __construct(
        protected SubscriptionService $subscriptionService
    ) {}

    public function index(Request $request): Response
    {
        return Inertia::render('Admin/Subscriptions/Index', [
            'metrics' => $this->subscriptionService->getFinancialMetrics(),
            'plans' => SubscriptionPlan::orderBy('price', 'asc')->get(),
            'subscribers' => $this->subscriptionService->getSubscribersDirectory($request),
            'filters' => $request->only(['search', 'plan']),
        ]);
    }

    public function grantUserPlan(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'plan_id' => ['required', 'exists:subscription_plans,id'],
            'grant_reason' => ['required', 'string', 'max:255'],
        ]);

        $targetUser = User::withTrashed()->findOrFail($validated['user_id']);
        $targetPlan = SubscriptionPlan::findOrFail($validated['plan_id']);

        $this->subscriptionService->grantUserPlan($targetUser, $targetPlan, $validated['grant_reason'], $request);

        return back()->with('success', "Plan override granted to {$targetUser->name}.");
    }

    public function storePlan(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['required', 'string', 'max:50', 'unique:subscription_plans,slug'],
            'price' => ['required', 'numeric', 'min:0'],
            'billing_period' => ['required', 'string', 'in:monthly,yearly,lifetime'],
            'entitlements' => ['nullable', 'array'],
            'is_active' => ['boolean'],
            'is_default' => ['boolean'],
        ]);

        $this->subscriptionService->storePlan($validated, $request);

        return back()->with('success', 'Subscription plan tier created successfully.');
    }
}
