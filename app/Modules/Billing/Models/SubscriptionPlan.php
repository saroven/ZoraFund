<?php

namespace App\Modules\Billing\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SubscriptionPlan extends Model
{
    use HasFactory;

    protected $table = 'subscription_plans';

    protected $fillable = [
        'name',
        'slug',
        'price',
        'currency',
        'billing_period',
        'entitlements',
        'is_active',
        'is_default',
    ];

    protected $casts = [
        'price' => 'decimal:2',
        'entitlements' => 'array',
        'is_active' => 'boolean',
        'is_default' => 'boolean',
    ];

    public function subscriptions(): HasMany
    {
        return $this->hasMany(Subscription::class, 'plan_id');
    }

    /**
     * Get single entitlement value from JSON dictionary.
     */
    public function getEntitlement(string $key, mixed $default = null): mixed
    {
        $entitlements = $this->entitlements ?? [];

        return $entitlements[$key] ?? $default;
    }
}
