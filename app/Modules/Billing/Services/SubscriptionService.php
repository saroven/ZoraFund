<?php

namespace App\Modules\Billing\Services;

use App\Models\User;
use App\Modules\Admin\Services\AdminActivityLogger;
use App\Modules\Billing\Models\Subscription;
use App\Modules\Billing\Models\SubscriptionPlan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class SubscriptionService
{
    public function __construct(
        protected AdminActivityLogger $activityLogger
    ) {}

    public function getFinancialMetrics(): array
    {
        $activeSubscriptions = Subscription::with('plan')
            ->where('status', 'active')
            ->get();

        $mrr = 0.0;
        foreach ($activeSubscriptions as $sub) {
            if (! $sub->plan) {
                continue;
            }

            // Normalize every tier to a monthly recurring value.
            $mrr += match ($sub->plan->billing_period) {
                'yearly' => ((float) $sub->plan->price) / 12,
                // Lifetime is one-time revenue, not recurring.
                'lifetime' => 0.0,
                default => (float) $sub->plan->price,
            };
        }

        $arr = $mrr * 12;
        $activeSubscribersCount = $activeSubscriptions->pluck('user_id')->unique()->count();
        $arpu = $activeSubscribersCount > 0 ? round($mrr / $activeSubscribersCount, 2) : 0.0;

        $thirtyDaysAgo = now()->subDays(30);

        // Genuine customer churn only: rows superseded by an admin grant
        // override are operations, not customers leaving.
        $canceledLast30DaysCount = Subscription::where('status', 'canceled')
            ->where('canceled_at', '>=', $thirtyDaysAgo)
            ->where('grant_reason', 'not like', 'Superseded by%')
            ->distinct('user_id')
            ->count('user_id');

        $activeSubscribersBefore30DaysCount = Subscription::where('status', 'active')
            ->where('created_at', '<=', $thirtyDaysAgo)
            ->distinct('user_id')
            ->count('user_id');

        $churnRate = $activeSubscribersBefore30DaysCount > 0
            ? round(($canceledLast30DaysCount / $activeSubscribersBefore30DaysCount) * 100, 2)
            : 0.0;

        return [
            'mrr' => round($mrr, 2),
            'arr' => round($arr, 2),
            'arpu' => $arpu,
            'churn_rate' => $churnRate,
            'active_subscribers_count' => $activeSubscribersCount,
            'canceled_last_30_days' => $canceledLast30DaysCount,
            'currency' => 'USD',
        ];
    }

    public function grantUserPlan(User $user, SubscriptionPlan $plan, string $reason, ?Request $request = null): Subscription
    {
        // NOTE: $reason is validated as required by callers (see
        // SubscriptionController::grantUserPlan); it is not re-validated here.
        if ($user->trashed()) {
            throw ValidationException::withMessages(['user_id' => 'Cannot grant a plan to a deleted user.']);
        }

        if ((bool) ($user->is_suspended ?? false)) {
            throw ValidationException::withMessages(['user_id' => 'Cannot grant a plan to a suspended user. Unsuspend the account first.']);
        }

        if (! $plan->is_active) {
            throw ValidationException::withMessages(['plan_id' => 'Cannot grant a deactivated plan tier. Activate it first.']);
        }

        // Same privilege boundary as user suspension/deletion: only
        // superadmins may touch panel users, never another superadmin.
        if ($user->can('view-admin-panel')) {
            $actor = $request?->user();
            abort_unless($actor && $actor->hasRole('superadmin'), 403, 'Only superadmins can manage admin subscriptions.');
            abort_if($user->hasRole('superadmin'), 403, 'Superadmin subscriptions cannot be modified from the panel.');
        }

        return DB::transaction(function () use ($user, $plan, $reason, $request) {
            // Cancel any existing active subscriptions for this user
            Subscription::where('user_id', $user->id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->get()
                ->each(fn (Subscription $existing) => $existing->update([
                    'status' => 'canceled',
                    'ends_at' => now(),
                    'canceled_at' => now(),
                    'grant_reason' => "Superseded by {$plan->slug} grant: {$reason}",
                ]));

            // Create new active subscription
            $subscription = Subscription::create([
                'user_id' => $user->id,
                'plan_id' => $plan->id,
                'status' => 'active',
                'gateway' => 'manual_admin',
                'grant_reason' => $reason,
                'starts_at' => now(),
            ]);

            if ($request && $request->user()) {
                $this->activityLogger->log(
                    $request,
                    'user.subscription_granted',
                    User::class,
                    (string) $user->id,
                    [
                        'plan_id' => $plan->id,
                        'plan_slug' => $plan->slug,
                        'grant_reason' => $reason,
                    ]
                );
            }

            return $subscription;
        });
    }

    public function subscribeUser(User $user, SubscriptionPlan $plan, string $gateway = 'self_serve', ?Request $request = null): Subscription
    {
        if ($user->trashed()) {
            throw ValidationException::withMessages(['plan_id' => 'Cannot subscribe a deleted user.']);
        }

        if ((bool) ($user->is_suspended ?? false)) {
            throw ValidationException::withMessages(['plan_id' => 'Cannot subscribe a suspended user account.']);
        }

        if (! $plan->is_active) {
            throw ValidationException::withMessages(['plan_id' => 'Cannot subscribe to an inactive plan tier.']);
        }

        return DB::transaction(function () use ($user, $plan, $gateway, $request) {
            // Cancel any existing active subscriptions for this user
            Subscription::where('user_id', $user->id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->get()
                ->each(fn (Subscription $existing) => $existing->update([
                    'status' => 'canceled',
                    'ends_at' => now(),
                    'canceled_at' => now(),
                    'grant_reason' => "Changed to {$plan->name} ({$plan->slug})",
                ]));

            $subscription = Subscription::create([
                'user_id' => $user->id,
                'plan_id' => $plan->id,
                'status' => 'active',
                'gateway' => $gateway,
                'grant_reason' => "Self-serve subscription to {$plan->name}",
                'starts_at' => now(),
            ]);

            if ($request && $request->user()) {
                $this->activityLogger->log(
                    $request,
                    'user.subscribed',
                    User::class,
                    (string) $user->id,
                    [
                        'plan_id' => $plan->id,
                        'plan_slug' => $plan->slug,
                        'gateway' => $gateway,
                    ]
                );
            }

            return $subscription;
        });
    }

    public function cancelUserSubscription(User $user, string $reason = 'User requested cancellation', ?Request $request = null): ?Subscription
    {
        $activeSub = Subscription::where('user_id', $user->id)
            ->where('status', 'active')
            ->first();

        if (! $activeSub) {
            return null;
        }

        // Cancel active subscription
        $activeSub->update([
            'status' => 'canceled',
            'ends_at' => now(),
            'canceled_at' => now(),
            'grant_reason' => 'Canceled: '.$reason,
        ]);

        if ($request && $request->user()) {
            $this->activityLogger->log(
                $request,
                'user.subscription_canceled_by_user',
                User::class,
                (string) $user->id,
                [
                    'subscription_id' => $activeSub->id,
                    'plan_id' => $activeSub->plan_id,
                    'cancel_reason' => $reason,
                ]
            );
        }

        // Fall back to default free plan if available
        $this->assignDefaultPlan($user);

        return $activeSub->fresh();
    }

    public function assignDefaultPlan(User $user): ?Subscription
    {
        $defaultPlan = SubscriptionPlan::where('is_default', true)->where('is_active', true)->first()
            ?? SubscriptionPlan::where('slug', 'free')->first();

        if (! $defaultPlan) {
            Log::warning('No default or free subscription plan found during registration grant.', ['user_id' => $user->id]);

            return null;
        }

        return DB::transaction(function () use ($user, $defaultPlan) {
            Subscription::where('user_id', $user->id)
                ->where('status', 'active')
                ->lockForUpdate()
                ->get()
                ->each(fn (Subscription $existing) => $existing->update([
                    'status' => 'canceled',
                    'ends_at' => now(),
                    'canceled_at' => now(),
                    'grant_reason' => "Superseded by {$defaultPlan->slug} grant: Default system registration grant",
                ]));

            return Subscription::create([
                'user_id' => $user->id,
                'plan_id' => $defaultPlan->id,
                'status' => 'active',
                'gateway' => 'manual_admin',
                'grant_reason' => 'Default system registration grant',
                'starts_at' => now(),
            ]);
        });
    }

    public function getSubscribersDirectory(Request $request)
    {
        // Only the active subscription is rendered; history stays out of the list query.
        $query = User::with(['activeSubscription.plan']);

        if ($search = $request->input('search')) {
            $escaped = addcslashes($search, '%_\\');
            $query->where(function ($q) use ($escaped) {
                $q->where('name', 'like', "%{$escaped}%")
                    ->orWhere('email', 'like', "%{$escaped}%");
            });
        }

        if ($planSlug = $request->input('plan')) {
            $query->whereHas('activeSubscription.plan', function ($q) use ($planSlug) {
                $q->where('slug', $planSlug);
            });
        }

        return $query->latest()->paginate(15)->withQueryString();
    }

    public function storePlan(array $data, ?Request $request = null): SubscriptionPlan
    {
        if (! empty($data['is_default'])) {
            SubscriptionPlan::where('is_default', true)->update(['is_default' => false]);
        }

        $plan = SubscriptionPlan::create([
            'name' => $data['name'],
            'slug' => $data['slug'],
            'price' => $data['price'],
            'currency' => $data['currency'] ?? 'USD',
            'billing_period' => $data['billing_period'] ?? 'monthly',
            'entitlements' => $data['entitlements'] ?? [],
            'is_active' => $data['is_active'] ?? true,
            'is_default' => $data['is_default'] ?? false,
        ]);

        if ($request && $request->user()) {
            $this->activityLogger->log(
                $request,
                'subscription_plan.created',
                SubscriptionPlan::class,
                (string) $plan->id,
                ['name' => $plan->name, 'slug' => $plan->slug]
            );
        }

        return $plan;
    }

    public function updatePlan(SubscriptionPlan $plan, array $data, ?Request $request = null): SubscriptionPlan
    {
        if (array_key_exists('is_active', $data) && ! $data['is_active'] && $plan->is_default) {
            throw ValidationException::withMessages(['is_active' => 'The default plan cannot be deactivated. Assign a new default first.']);
        }

        if (array_key_exists('is_default', $data) && ! $data['is_default'] && $plan->is_default) {
            $otherDefaultExists = SubscriptionPlan::where('is_default', true)
                ->where('id', '!=', $plan->id)
                ->exists();
            if (! $otherDefaultExists) {
                throw ValidationException::withMessages(['is_default' => 'Cannot unset the default plan without assigning a new default.']);
            }
        }

        if (! empty($data['is_default'])) {
            SubscriptionPlan::where('is_default', true)
                ->where('id', '!=', $plan->id)
                ->update(['is_default' => false]);
        }

        $before = $plan->only(['name', 'slug', 'price', 'billing_period', 'is_active', 'is_default']);

        $plan->update([
            'name' => $data['name'] ?? $plan->name,
            'slug' => $data['slug'] ?? $plan->slug,
            'price' => $data['price'] ?? $plan->price,
            'currency' => $data['currency'] ?? $plan->currency,
            'billing_period' => $data['billing_period'] ?? $plan->billing_period,
            'entitlements' => $data['entitlements'] ?? $plan->entitlements,
            'is_active' => $data['is_active'] ?? $plan->is_active,
            'is_default' => $data['is_default'] ?? $plan->is_default,
        ]);

        if ($request && $request->user()) {
            $this->activityLogger->log(
                $request,
                'subscription_plan.updated',
                SubscriptionPlan::class,
                (string) $plan->id,
                ['before' => $before, 'after' => $plan->fresh()->only(['name', 'slug', 'price', 'billing_period', 'is_active', 'is_default'])]
            );
        }

        return $plan->fresh();
    }

    public function cancelSubscription(Subscription $subscription, string $reason, ?Request $request = null): Subscription
    {
        // NOTE: $reason is validated as required by callers (see
        // SubscriptionController::cancelSubscription); it is not re-validated here.
        if ($subscription->status !== 'active') {
            throw ValidationException::withMessages(['subscription' => 'Only active subscriptions can be canceled.']);
        }

        $target = $subscription->user;
        if ($target && $target->can('view-admin-panel')) {
            $actor = $request?->user();
            abort_unless($actor && $actor->hasRole('superadmin'), 403, 'Only superadmins can manage admin subscriptions.');
            abort_if($target->hasRole('superadmin'), 403, 'Superadmin subscriptions cannot be modified from the panel.');
        }

        $subscription->update([
            'status' => 'canceled',
            'ends_at' => now(),
            'canceled_at' => now(),
            'grant_reason' => 'Canceled: '.trim($reason),
        ]);

        if ($request && $request->user()) {
            $this->activityLogger->log(
                $request,
                'user.subscription_canceled',
                User::class,
                (string) $subscription->user_id,
                [
                    'subscription_id' => $subscription->id,
                    'plan_id' => $subscription->plan_id,
                    'cancel_reason' => trim($reason),
                ]
            );
        }

        return $subscription->fresh();
    }

    /**
     * Permanently delete a plan tier. Only plans with no subscription
     * history (active or canceled) can be removed; anything referenced
     * must be deactivated instead to preserve the audit trail.
     */
    public function deletePlan(SubscriptionPlan $plan, ?Request $request = null): void
    {
        if ($plan->is_default) {
            throw ValidationException::withMessages(['plan' => 'The default plan cannot be deleted. Assign a new default first.']);
        }

        $referenceCount = Subscription::where('plan_id', $plan->id)->count();
        if ($referenceCount > 0) {
            throw ValidationException::withMessages(['plan' => "Cannot delete a plan with subscription history ({$referenceCount} record(s)). Deactivate it instead."]);
        }

        $snapshot = $plan->only(['name', 'slug', 'price', 'billing_period']);
        $plan->delete();

        if ($request && $request->user()) {
            $this->activityLogger->log(
                $request,
                'subscription_plan.deleted',
                SubscriptionPlan::class,
                (string) $plan->id,
                $snapshot
            );
        }
    }
}
