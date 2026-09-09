<?php

namespace App\Modules\Billing\Traits;

use App\Modules\Billing\Models\Subscription;
use App\Modules\Billing\Models\SubscriptionPlan;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

trait HasSubscription
{
    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class);
    }

    public function activeSubscription(): HasOne
    {
        return $this->hasOne(Subscription::class)->where('status', 'active')->latestOfMany('starts_at');
    }

    public function currentPlan(): ?SubscriptionPlan
    {
        return $this->activeSubscription?->plan;
    }

    public function canUseFeature(string $featureKey): bool
    {
        $plan = $this->currentPlan();

        if (! $plan || ! $plan->entitlements) {
            return false;
        }

        return (bool) ($plan->entitlements[$featureKey] ?? false);
    }

    public function getEntitlementLimit(string $featureKey, int $default = -1): int
    {
        $plan = $this->currentPlan();

        if (! $plan || ! $plan->entitlements) {
            return $default;
        }

        return (int) ($plan->entitlements[$featureKey] ?? $default);
    }
}
