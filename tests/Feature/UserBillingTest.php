<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Billing\Models\Subscription;
use App\Modules\Billing\Models\SubscriptionPlan;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserBillingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SubscriptionPlanSeeder::class);
    }

    public function test_guest_is_redirected_to_login_from_billing(): void
    {
        $response = $this->get(route('settings.billing'));
        $response->assertRedirect(route('login'));
    }

    public function test_user_can_view_billing_page(): void
    {
        $user = User::factory()->create();
        $freePlan = SubscriptionPlan::where('slug', 'free')->first();
        Subscription::create([
            'user_id' => $user->id,
            'plan_id' => $freePlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $response = $this->actingAs($user)->get(route('settings.billing'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Settings/Billing')
            ->has('activeSubscription')
            ->where('activeSubscription.plan.slug', 'free')
            ->has('plans', 3)
            ->has('history')
        );
    }

    public function test_user_can_upgrade_from_free_to_pro(): void
    {
        $user = User::factory()->create();
        $freePlan = SubscriptionPlan::where('slug', 'free')->first();
        Subscription::create([
            'user_id' => $user->id,
            'plan_id' => $freePlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $this->assertFalse($user->canUseFeature('receipt_uploads_enabled'));
        $this->assertFalse($user->canUseFeature('health_diagnostics_enabled'));

        $proPlan = SubscriptionPlan::where('slug', 'pro')->first();

        $response = $this->actingAs($user)->post(route('settings.billing.subscribe'), [
            'plan_id' => $proPlan->id,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $user->refresh();
        $this->assertEquals('pro', $user->currentPlan()?->slug);
        $this->assertTrue($user->canUseFeature('receipt_uploads_enabled'));
        $this->assertTrue($user->canUseFeature('health_diagnostics_enabled'));
        $this->assertTrue($user->canUseFeature('ai_insights_enabled'));
    }

    public function test_user_cannot_subscribe_to_inactive_plan(): void
    {
        $user = User::factory()->create();
        $inactivePlan = SubscriptionPlan::create([
            'name' => 'Legacy Plan',
            'slug' => 'legacy',
            'price' => 5.00,
            'currency' => 'USD',
            'billing_period' => 'monthly',
            'entitlements' => [],
            'is_active' => false,
            'is_default' => false,
        ]);

        $response = $this->actingAs($user)->post(route('settings.billing.subscribe'), [
            'plan_id' => $inactivePlan->id,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('error');
    }

    public function test_user_cannot_subscribe_to_nonexistent_plan(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->post(route('settings.billing.subscribe'), [
            'plan_id' => 99999,
        ]);

        $response->assertSessionHasErrors(['plan_id']);
    }

    public function test_user_cannot_subscribe_to_same_active_plan(): void
    {
        $user = User::factory()->create();
        $proPlan = SubscriptionPlan::where('slug', 'pro')->first();
        Subscription::create([
            'user_id' => $user->id,
            'plan_id' => $proPlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $response = $this->actingAs($user)->post(route('settings.billing.subscribe'), [
            'plan_id' => $proPlan->id,
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('info');
    }

    public function test_user_can_cancel_paid_subscription_and_revert_to_free(): void
    {
        $user = User::factory()->create();
        $proPlan = SubscriptionPlan::where('slug', 'pro')->first();
        Subscription::create([
            'user_id' => $user->id,
            'plan_id' => $proPlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $this->assertTrue($user->canUseFeature('receipt_uploads_enabled'));

        $response = $this->actingAs($user)->post(route('settings.billing.cancel'), [
            'reason' => 'Too expensive for my current budget',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $user->refresh();
        $this->assertEquals('free', $user->currentPlan()?->slug);
        $this->assertFalse($user->canUseFeature('receipt_uploads_enabled'));
    }

    public function test_canceling_free_plan_returns_info_message(): void
    {
        $user = User::factory()->create();
        $freePlan = SubscriptionPlan::where('slug', 'free')->first();
        Subscription::create([
            'user_id' => $user->id,
            'plan_id' => $freePlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $response = $this->actingAs($user)->post(route('settings.billing.cancel'));

        $response->assertRedirect();
        $response->assertSessionHas('info');
    }
}
