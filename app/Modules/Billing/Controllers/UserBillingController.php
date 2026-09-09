<?php

namespace App\Modules\Billing\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Billing\Models\SubscriptionPlan;
use App\Modules\Billing\Services\SubscriptionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserBillingController extends Controller
{
    public function __construct(
        protected SubscriptionService $subscriptionService
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();

        // Load active subscription with plan
        $activeSubscription = $user->activeSubscription()->with('plan')->first();

        // Active plans available for subscribing
        $plans = SubscriptionPlan::where('is_active', true)
            ->orderBy('price')
            ->get();

        // History of past subscriptions
        $history = $user->subscriptions()
            ->with('plan')
            ->latest('created_at')
            ->take(10)
            ->get()
            ->map(function ($sub) {
                return [
                    'id' => $sub->id,
                    'plan_name' => $sub->plan?->name ?? 'Custom Plan',
                    'plan_slug' => $sub->plan?->slug ?? 'custom',
                    'price' => $sub->plan?->price ?? 0,
                    'currency' => $sub->plan?->currency ?? 'USD',
                    'billing_period' => $sub->plan?->billing_period ?? 'monthly',
                    'status' => $sub->status,
                    'gateway' => $sub->gateway ?? 'direct',
                    'starts_at' => $sub->starts_at?->toIso8601String(),
                    'ends_at' => $sub->ends_at?->toIso8601String(),
                    'canceled_at' => $sub->canceled_at?->toIso8601String(),
                    'created_at' => $sub->created_at?->toIso8601String(),
                ];
            });

        return Inertia::render('Settings/Billing', [
            'activeSubscription' => $activeSubscription ? [
                'id' => $activeSubscription->id,
                'status' => $activeSubscription->status,
                'gateway' => $activeSubscription->gateway,
                'starts_at' => $activeSubscription->starts_at?->toIso8601String(),
                'ends_at' => $activeSubscription->ends_at?->toIso8601String(),
                'trial_ends_at' => $activeSubscription->trial_ends_at?->toIso8601String(),
                'plan' => $activeSubscription->plan,
            ] : null,
            'plans' => $plans,
            'history' => $history,
        ]);
    }

    public function subscribe(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'plan_id' => ['required', 'exists:subscription_plans,id'],
        ]);

        $plan = SubscriptionPlan::findOrFail($validated['plan_id']);

        if (! $plan->is_active) {
            return redirect()->back()->with('error', 'This plan tier is currently unavailable.');
        }

        $user = $request->user();
        if ($user->currentPlan()?->id === $plan->id) {
            return redirect()->back()->with('info', "You are already subscribed to the {$plan->name} tier.");
        }

        $this->subscriptionService->subscribeUser($user, $plan, 'self_serve', $request);

        return redirect()->back()->with('success', "You have successfully subscribed to the {$plan->name} tier!");
    }

    public function cancel(Request $request): RedirectResponse
    {
        $user = $request->user();
        $currentPlan = $user->currentPlan();

        if (! $currentPlan || $currentPlan->slug === 'free') {
            return redirect()->back()->with('info', 'You are currently on the baseline Free tier.');
        }

        $this->subscriptionService->cancelUserSubscription(
            $user,
            $request->input('reason', 'Canceled by user from billing settings'),
            $request
        );

        return redirect()->back()->with('success', 'Your subscription has been canceled. Your account has been reverted to the Free plan.');
    }
}
