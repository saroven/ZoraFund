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
        $plan = method_exists($this->resource, 'currentPlan') ? $this->resource->currentPlan() : null;
        $isVerified = $this->hasVerifiedEmail();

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
            'avatar_url' => $this->avatar_url,
            'is_suspended' => (bool) $this->is_suspended,
            'subscription' => [
                'plan' => $plan?->name ?? 'Free',
                'slug' => $plan?->slug ?? 'free',
                'max_accounts' => method_exists($this->resource, 'getEntitlementLimit')
                    ? $this->resource->getEntitlementLimit('max_accounts', 3)
                    : 3,
                'health_diagnostics_enabled' => method_exists($this->resource, 'canUseFeature')
                    ? $this->resource->canUseFeature('health_diagnostics_enabled')
                    : false,
                'receipt_uploads_enabled' => method_exists($this->resource, 'canUseFeature')
                    ? $this->resource->canUseFeature('receipt_uploads_enabled')
                    : false,
                'ai_insights_enabled' => method_exists($this->resource, 'canUseFeature')
                    ? $this->resource->canUseFeature('ai_insights_enabled')
                    : false,
                'report_exports_enabled' => method_exists($this->resource, 'canUseFeature')
                    ? $this->resource->canUseFeature('report_exports_enabled')
                    : false,
                'recurring_rules_enabled' => method_exists($this->resource, 'canUseFeature')
                    ? ($this->resource->getEntitlementLimit('max_recurring', 5) !== 0)
                    : true,
            ],
            ...$this->timestamps(),
        ];
    }
}
