<?php

namespace App\Modules\User\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class UserResource extends BaseApiResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        try {
            $plan = method_exists($this->resource, 'currentPlan') ? $this->resource->currentPlan() : null;
        } catch (\Throwable) {
            $plan = null;
        }

        try {
            $isVerified = $this->hasVerifiedEmail();
        } catch (\Throwable) {
            $isVerified = false;
        }

        try {
            $avatarUrl = $this->avatar_url;
        } catch (\Throwable) {
            $avatarUrl = null;
        }

        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'email_verified_at' => $isVerified
                ? ($this->email_verified_at?->toIso8601String() ?? now()->toIso8601String())
                : null,
            'is_email_verified' => $isVerified,
            'currency' => $this->currency ?? 'BDT',
            'timezone' => $this->timezone ?? 'Asia/Dhaka',
            'locale' => $this->locale ?? 'en',
            'avatar_url' => $avatarUrl,
            'has_password' => $this->hasPassword(),
            'auth_provider' => $this->auth_provider ?? 'email',
            'is_suspended' => (bool) $this->is_suspended,
            'subscription' => [
                'plan' => $plan?->name ?? 'Free',
                'slug' => $plan?->slug ?? 'free',
                'max_accounts' => method_exists($this->resource, 'getEntitlementLimit')
                    ? (rescue(fn () => $this->resource->getEntitlementLimit('max_accounts', 3), 3))
                    : 3,
                'health_diagnostics_enabled' => method_exists($this->resource, 'canUseFeature')
                    ? (rescue(fn () => $this->resource->canUseFeature('health_diagnostics_enabled'), false))
                    : false,
                'receipt_uploads_enabled' => method_exists($this->resource, 'canUseFeature')
                    ? (rescue(fn () => $this->resource->canUseFeature('receipt_uploads_enabled'), false))
                    : false,
                'ai_insights_enabled' => method_exists($this->resource, 'canUseFeature')
                    ? (rescue(fn () => $this->resource->canUseFeature('ai_insights_enabled'), false))
                    : false,
                'report_exports_enabled' => method_exists($this->resource, 'canUseFeature')
                    ? (rescue(fn () => $this->resource->canUseFeature('report_exports_enabled'), false))
                    : false,
                'recurring_rules_enabled' => method_exists($this->resource, 'canUseFeature')
                    ? (rescue(fn () => $this->resource->getEntitlementLimit('max_recurring', 5) !== 0, true))
                    : true,
            ],
            ...$this->timestamps(),
        ];
    }
}
