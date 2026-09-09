<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Billing\Models\Subscription;
use App\Modules\Billing\Models\SubscriptionPlan;
use App\Modules\Billing\Services\SubscriptionService;
use Database\Seeders\AdminRolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminGuardsTest extends TestCase
{
    use RefreshDatabase;

    protected User $superadmin;

    protected User $otherSuperadmin;

    protected User $supportUser;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminRolesAndPermissionsSeeder::class);

        $this->superadmin = User::factory()->create([
            'password' => Hash::make('secret-admin-password'),
        ]);
        $this->superadmin->assignRole('superadmin');

        $this->otherSuperadmin = User::factory()->create();
        $this->otherSuperadmin->assignRole('superadmin');

        $this->supportUser = User::factory()->create();
        $this->supportUser->assignRole('support');
    }

    public function test_admin_cannot_suspend_own_account(): void
    {
        $this->actingAs($this->superadmin)
            ->patch(route('admin.users.suspend', $this->superadmin))
            ->assertStatus(403);

        $this->assertFalse($this->superadmin->fresh()->is_suspended);
    }

    public function test_superadmin_cannot_suspend_another_superadmin(): void
    {
        $this->actingAs($this->superadmin)
            ->patch(route('admin.users.suspend', $this->otherSuperadmin))
            ->assertStatus(403);

        $this->assertFalse($this->otherSuperadmin->fresh()->is_suspended);
    }

    public function test_superadmin_can_suspend_support_user(): void
    {
        $this->actingAs($this->superadmin)
            ->patch(route('admin.users.suspend', $this->supportUser))
            ->assertRedirect();

        $this->assertTrue($this->supportUser->fresh()->is_suspended);
    }

    public function test_superadmin_cannot_delete_another_superadmin(): void
    {
        $this->actingAs($this->superadmin)
            ->delete(route('admin.users.destroy', $this->otherSuperadmin))
            ->assertStatus(403);

        $this->assertDatabaseHas('users', ['id' => $this->otherSuperadmin->id]);
    }

    public function test_suspended_user_cannot_login(): void
    {
        $user = User::factory()->create(['password' => Hash::make('password')]);
        $user->is_suspended = true;
        $user->save();

        $response = $this->post('/login', [
            'email' => $user->email,
            'password' => 'password',
        ]);

        $response->assertSessionHasErrors('email');
        $this->assertGuest();
    }

    public function test_suspended_session_is_terminated_on_next_request(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user);

        $user->is_suspended = true;
        $user->save();

        $this->get(route('dashboard'))->assertRedirect('/login');
        $this->assertGuest();
    }

    public function test_mrr_normalizes_billing_periods(): void
    {
        $monthly = SubscriptionPlan::create([
            'name' => 'Monthly', 'slug' => 'monthly-test', 'price' => 10.00,
            'currency' => 'USD', 'billing_period' => 'monthly',
            'entitlements' => [], 'is_active' => true, 'is_default' => false,
        ]);
        $yearly = SubscriptionPlan::create([
            'name' => 'Yearly', 'slug' => 'yearly-test', 'price' => 120.00,
            'currency' => 'USD', 'billing_period' => 'yearly',
            'entitlements' => [], 'is_active' => true, 'is_default' => false,
        ]);
        $lifetime = SubscriptionPlan::create([
            'name' => 'Lifetime', 'slug' => 'lifetime-test', 'price' => 100.00,
            'currency' => 'USD', 'billing_period' => 'lifetime',
            'entitlements' => [], 'is_active' => true, 'is_default' => false,
        ]);

        foreach ([$monthly, $yearly, $lifetime] as $i => $plan) {
            Subscription::create([
                'user_id' => User::factory()->create()->id,
                'plan_id' => $plan->id,
                'status' => 'active',
                'gateway' => 'test',
                'starts_at' => now(),
            ]);
        }

        $metrics = app(SubscriptionService::class)->getFinancialMetrics();

        // 10 (monthly) + 120/12 (yearly) + 0 (lifetime one-time) = 20
        $this->assertEquals(20.0, $metrics['mrr']);
    }

    public function test_health_versions_redacted_for_support_but_visible_to_superadmin(): void
    {
        $superadminResponse = $this->actingAs($this->superadmin)->get(route('admin.health.index'));
        $superadminResponse->assertStatus(200);

        $supportResponse = $this->actingAs($this->supportUser)->get(route('admin.health.index'));
        $supportResponse->assertStatus(200);
        $supportResponse->assertInertia(fn ($page) => $page
            ->where('telemetry.runtime.phpVersion', 'Restricted')
            ->where('telemetry.runtime.laravelVersion', 'Restricted')
            ->where('telemetry.database.dbSize', 'Restricted'));
    }
}
