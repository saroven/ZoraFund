<?php

namespace Tests\Feature;

use App\Enums\AdminPermission;
use App\Models\User;
use App\Modules\Billing\Models\Subscription;
use App\Modules\Billing\Models\SubscriptionPlan;
use App\Modules\Billing\Services\SubscriptionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminSubscriptionTest extends TestCase
{
    use RefreshDatabase;

    protected User $adminUser;

    protected User $regularUser;

    protected SubscriptionPlan $freePlan;

    protected SubscriptionPlan $proPlan;

    protected function setUp(): void
    {
        parent::setUp();

        // Seed roles & permissions
        $superadminRole = Role::create(['name' => 'superadmin', 'guard_name' => 'web']);
        $permission = Permission::create([
            'name' => AdminPermission::MANAGE_SUBSCRIPTIONS->value,
            'guard_name' => 'web',
        ]);
        Permission::create([
            'name' => AdminPermission::VIEW_ADMIN_PANEL->value,
            'guard_name' => 'web',
        ]);

        $superadminRole->givePermissionTo(AdminPermission::MANAGE_SUBSCRIPTIONS->value);
        $superadminRole->givePermissionTo(AdminPermission::VIEW_ADMIN_PANEL->value);

        $this->adminUser = User::factory()->create();
        $this->adminUser->assignRole('superadmin');

        $this->regularUser = User::factory()->create();

        // Create baseline plans
        $this->freePlan = SubscriptionPlan::create([
            'name' => 'Free Baseline',
            'slug' => 'free',
            'price' => 0.00,
            'currency' => 'USD',
            'billing_period' => 'monthly',
            'entitlements' => ['max_accounts' => 3, 'max_goals' => 3],
            'is_active' => true,
            'is_default' => true,
        ]);

        $this->proPlan = SubscriptionPlan::create([
            'name' => 'Pro Wealth',
            'slug' => 'pro',
            'price' => 10.00,
            'currency' => 'USD',
            'billing_period' => 'monthly',
            'entitlements' => ['max_accounts' => -1, 'max_goals' => -1],
            'is_active' => true,
            'is_default' => false,
        ]);
    }

    public function test_admin_with_permission_can_view_subscriptions_index(): void
    {
        $response = $this->actingAs($this->adminUser)->get(route('admin.subscriptions.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Admin/Subscriptions/Index')
            ->has('metrics')
            ->has('plans')
            ->has('subscribers')
        );
    }

    public function test_user_without_permission_cannot_view_subscriptions_index(): void
    {
        $response = $this->actingAs($this->regularUser)->get(route('admin.subscriptions.index'));

        $response->assertStatus(403);
    }

    public function test_financial_metrics_calculation(): void
    {
        // Attach active Pro plan to regular user ($10/mo)
        Subscription::create([
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->proPlan->id,
            'status' => 'active',
            'gateway' => 'manual_admin',
            'grant_reason' => 'Test active sub',
            'starts_at' => now(),
        ]);

        $service = app(SubscriptionService::class);
        $metrics = $service->getFinancialMetrics();

        $this->assertEquals(10.00, $metrics['mrr']);
        $this->assertEquals(120.00, $metrics['arr']);
        $this->assertEquals(10.00, $metrics['arpu']);
        $this->assertEquals(1, $metrics['active_subscribers_count']);
    }

    public function test_admin_can_grant_user_plan_override_with_reason(): void
    {
        $response = $this->actingAs($this->adminUser)->post(route('admin.subscriptions.grant'), [
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->proPlan->id,
            'grant_reason' => 'VIP Ambassador upgrade grant',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('subscriptions', [
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->proPlan->id,
            'status' => 'active',
            'grant_reason' => 'VIP Ambassador upgrade grant',
        ]);
    }

    public function test_granting_new_plan_cancels_previous_active_subscription(): void
    {
        // Grant free plan first
        $oldSub = Subscription::create([
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->freePlan->id,
            'status' => 'active',
            'gateway' => 'manual_admin',
            'starts_at' => now()->subDays(10),
        ]);

        // Grant pro plan
        $this->actingAs($this->adminUser)->post(route('admin.subscriptions.grant'), [
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->proPlan->id,
            'grant_reason' => 'Upgraded to Pro',
        ]);

        $this->assertDatabaseHas('subscriptions', [
            'id' => $oldSub->id,
            'status' => 'canceled',
        ]);

        $this->assertDatabaseHas('subscriptions', [
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->proPlan->id,
            'status' => 'active',
        ]);
    }

    public function test_grant_user_plan_requires_mandatory_reason(): void
    {
        $response = $this->actingAs($this->adminUser)->post(route('admin.subscriptions.grant'), [
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->proPlan->id,
            'grant_reason' => '',
        ]);

        $response->assertSessionHasErrors(['grant_reason']);
    }

    public function test_newly_registered_user_gets_default_free_plan_assigned(): void
    {
        $response = $this->post(route('register'), [
            'name' => 'New SaaS User',
            'email' => 'newsaasuser@pwms.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

        $response->assertRedirect();

        $newUser = User::where('email', 'newsaasuser@pwms.test')->firstOrFail();
        $this->assertNotNull($newUser->activeSubscription);
        $this->assertEquals($this->freePlan->id, $newUser->activeSubscription->plan_id);
    }

    public function test_admin_can_create_new_subscription_plan_tier(): void
    {
        $response = $this->actingAs($this->adminUser)->post(route('admin.subscriptions.plans.store'), [
            'name' => 'Enterprise Custom',
            'slug' => 'enterprise-custom',
            'price' => 99.99,
            'billing_period' => 'monthly',
            'is_active' => true,
            'is_default' => false,
            'entitlements' => ['max_accounts' => -1],
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertDatabaseHas('subscription_plans', [
            'slug' => 'enterprise-custom',
            'price' => 99.99,
        ]);
    }

    public function test_user_cannot_exceed_plan_account_limit(): void
    {
        $limitedPlan = SubscriptionPlan::create([
            'name' => 'Limited Plan',
            'slug' => 'limited-plan',
            'price' => 0.00,
            'currency' => 'USD',
            'billing_period' => 'monthly',
            'entitlements' => ['max_accounts' => 1],
            'is_active' => true,
        ]);

        Subscription::create([
            'user_id' => $this->regularUser->id,
            'plan_id' => $limitedPlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $this->regularUser->accounts()->create([
            'name' => 'First Account',
            'type' => 'bank',
            'balance' => 1000,
        ]);

        $response = $this->actingAs($this->regularUser)->post(route('accounts.store'), [
            'name' => 'Second Account',
            'type' => 'cash',
            'initial_balance' => 500,
            'currency' => 'USD',
        ]);

        $response->assertSessionHas('error');
        $this->assertEquals(1, $this->regularUser->accounts()->count());
    }

    public function test_admin_can_update_plan_price_and_entitlements(): void
    {
        $response = $this->actingAs($this->adminUser)->patch(route('admin.subscriptions.plans.update', $this->proPlan), [
            'name' => 'Pro Wealth Plus',
            'slug' => 'pro',
            'price' => 19.99,
            'billing_period' => 'monthly',
            'entitlements' => ['max_accounts' => 10],
            'is_active' => true,
            'is_default' => false,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('subscription_plans', [
            'id' => $this->proPlan->id,
            'name' => 'Pro Wealth Plus',
            'price' => 19.99,
        ]);
    }

    public function test_admin_cannot_deactivate_default_plan(): void
    {
        $response = $this->actingAs($this->adminUser)->patch(
            route('admin.subscriptions.plans.toggle-active', $this->freePlan)
        );

        $response->assertSessionHasErrors('is_active');
        $this->assertTrue($this->freePlan->fresh()->is_active);
    }

    public function test_admin_can_cancel_active_subscription_with_reason(): void
    {
        $subscription = Subscription::create([
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->proPlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $response = $this->actingAs($this->adminUser)->post(
            route('admin.subscriptions.cancel', $subscription),
            ['cancel_reason' => 'Fraud review case #42']
        );

        $response->assertRedirect();
        $this->assertEquals('canceled', $subscription->fresh()->status);
        $this->assertNotNull($subscription->fresh()->canceled_at);
    }

    public function test_cancel_requires_reason_and_active_status(): void
    {
        $subscription = Subscription::create([
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->proPlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $this->actingAs($this->adminUser)
            ->post(route('admin.subscriptions.cancel', $subscription), [])
            ->assertSessionHasErrors('cancel_reason');

        $this->actingAs($this->adminUser)->post(
            route('admin.subscriptions.cancel', $subscription),
            ['cancel_reason' => 'First cancel']
        )->assertRedirect();

        // Second cancel on the same (now canceled) subscription → inline error.
        $this->actingAs($this->adminUser)->post(
            route('admin.subscriptions.cancel', $subscription->fresh()),
            ['cancel_reason' => 'Again']
        )->assertSessionHasErrors('subscription');
    }

    public function test_regular_user_is_forbidden_from_managing_subscriptions(): void
    {
        $this->actingAs($this->regularUser)
            ->patch(route('admin.subscriptions.plans.update', $this->proPlan), [
                'name' => 'Hacked',
                'slug' => 'pro',
                'price' => 0,
                'billing_period' => 'monthly',
            ])
            ->assertStatus(403);

        $subscription = Subscription::create([
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->proPlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $this->actingAs($this->regularUser)
            ->post(route('admin.subscriptions.cancel', $subscription), ['cancel_reason' => 'x'])
            ->assertStatus(403);
    }

    public function test_grant_is_rejected_for_suspended_trashed_and_inactive_targets(): void
    {
        $suspended = User::factory()->create(['is_suspended' => true]);
        $this->actingAs($this->adminUser)->post(route('admin.subscriptions.grant'), [
            'user_id' => $suspended->id,
            'plan_id' => $this->proPlan->id,
            'grant_reason' => 'Should fail',
        ])->assertSessionHasErrors('user_id');

        $trashed = User::factory()->create();
        $trashed->delete();
        $this->actingAs($this->adminUser)->post(route('admin.subscriptions.grant'), [
            'user_id' => $trashed->id,
            'plan_id' => $this->proPlan->id,
            'grant_reason' => 'Should fail',
        ])->assertSessionHasErrors('user_id');

        $inactivePlan = SubscriptionPlan::create([
            'name' => 'Retired', 'slug' => 'retired', 'price' => 5.00,
            'currency' => 'USD', 'billing_period' => 'monthly',
            'entitlements' => [], 'is_active' => false, 'is_default' => false,
        ]);
        $this->actingAs($this->adminUser)->post(route('admin.subscriptions.grant'), [
            'user_id' => $this->regularUser->id,
            'plan_id' => $inactivePlan->id,
            'grant_reason' => 'Should fail',
        ])->assertSessionHasErrors('plan_id');

        // None of the rejected grants created a subscription.
        $this->assertEquals(0, Subscription::where('user_id', $suspended->id)->count());
        $this->assertEquals(0, Subscription::where('user_id', $trashed->id)->count());
    }

    public function test_grant_to_admin_accounts_requires_superadmin_and_never_superadmin(): void
    {
        $otherSuperadmin = User::factory()->create();
        $otherSuperadmin->assignRole('superadmin');

        // Even a superadmin cannot grant to another superadmin.
        $this->actingAs($this->adminUser)->post(route('admin.subscriptions.grant'), [
            'user_id' => $otherSuperadmin->id,
            'plan_id' => $this->proPlan->id,
            'grant_reason' => 'Should fail',
        ])->assertStatus(403);

        $this->assertEquals(0, Subscription::where('user_id', $otherSuperadmin->id)->count());
    }

    public function test_admin_can_delete_plan_with_no_history(): void
    {
        $disposable = SubscriptionPlan::create([
            'name' => 'Disposable', 'slug' => 'disposable', 'price' => 1.00,
            'currency' => 'USD', 'billing_period' => 'monthly',
            'entitlements' => [], 'is_active' => false, 'is_default' => false,
        ]);

        $this->actingAs($this->adminUser)
            ->delete(route('admin.subscriptions.plans.destroy', $disposable))
            ->assertRedirect();

        $this->assertDatabaseMissing('subscription_plans', ['id' => $disposable->id]);
    }

    public function test_delete_is_blocked_for_default_and_referenced_plans(): void
    {
        // Default plan can never be deleted.
        $this->actingAs($this->adminUser)
            ->delete(route('admin.subscriptions.plans.destroy', $this->freePlan))
            ->assertSessionHasErrors('plan');
        $this->assertDatabaseHas('subscription_plans', ['id' => $this->freePlan->id]);

        // Plan with subscription history (even canceled) is preserved.
        Subscription::create([
            'user_id' => $this->regularUser->id,
            'plan_id' => $this->proPlan->id,
            'status' => 'canceled',
            'starts_at' => now()->subMonth(),
            'canceled_at' => now(),
        ]);

        $this->actingAs($this->adminUser)
            ->delete(route('admin.subscriptions.plans.destroy', $this->proPlan))
            ->assertSessionHasErrors('plan');
        $this->assertDatabaseHas('subscription_plans', ['id' => $this->proPlan->id]);
    }

    public function test_grant_overrides_do_not_pollute_churn(): void
    {
        $user = User::factory()->create();
        Subscription::create([
            'user_id' => $user->id,
            'plan_id' => $this->proPlan->id,
            'status' => 'active',
            'gateway' => 'stripe',
            'starts_at' => now()->subDays(40),
            'created_at' => now()->subDays(40),
        ]);

        // Admin override supersedes the row — must not count as churn.
        app(\App\Modules\Billing\Services\SubscriptionService::class)
            ->grantUserPlan($user, $this->freePlan, 'Test override', null);

        $metrics = app(\App\Modules\Billing\Services\SubscriptionService::class)->getFinancialMetrics();

        $this->assertEquals(0, $metrics['canceled_last_30_days']);
        $this->assertEquals(0.0, $metrics['churn_rate']);
    }
}
