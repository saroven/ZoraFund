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
        try {
            return $this->activeSubscription?->plan;
        } catch (\Throwable $e) {
            return null;
        }
    }

    public function canUseFeature(string $featureKey): bool
    {
        try {
            $plan = $this->currentPlan();

            if (! $plan || ! $plan->entitlements) {
                return false;
            }

            return (bool) ($plan->entitlements[$featureKey] ?? false);
        } catch (\Throwable $e) {
            return false;
        }
    }

    public function getEntitlementLimit(string $featureKey, int $default = -1): int
    {
        try {
            $plan = $this->currentPlan();

            if (! $plan || ! $plan->entitlements) {
                return $default;
            }

            return (int) ($plan->entitlements[$featureKey] ?? $default);
        } catch (\Throwable $e) {
            return $default;
        }
    }
}
