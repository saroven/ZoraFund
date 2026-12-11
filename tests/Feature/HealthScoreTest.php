<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Billing\Models\Subscription;
use App\Modules\Billing\Models\SubscriptionPlan;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HealthScoreTest extends TestCase
{
    use RefreshDatabase;

    private User $proUser;

    private User $freeUser;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SubscriptionPlanSeeder::class);

        // Pro user — health_diagnostics_enabled = true
        $this->proUser = User::factory()->create();
        $proPlan = SubscriptionPlan::where('slug', 'pro')->first();
        Subscription::create([
            'user_id' => $this->proUser->id,
            'plan_id' => $proPlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        // Free user — health_diagnostics_enabled = false
        $this->freeUser = User::factory()->create();
        $freePlan = SubscriptionPlan::where('slug', 'free')->first();
        Subscription::create([
            'user_id' => $this->freeUser->id,
            'plan_id' => $freePlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);
    }

    /* ──── Health Score Endpoint ──── */

    public function test_guest_is_redirected_from_health_score(): void
    {
        $this->get('/api/health-score')
            ->assertRedirect(route('login'));
    }

    public function test_authenticated_user_can_access_health_score(): void
    {
        $response = $this->actingAs($this->freeUser)
            ->getJson('/api/health-score');

        $response->assertOk()
            ->assertJsonStructure([
                'success',
                'data' => [
                    'composite',
                    'grade',
                    'subs' => [
                        'savings_rate',
                        'emergency_fund',
                        'debt_to_income',
                        'goal_progress',
                    ],
                ],
            ]);
    }

    /* ──── Diagnostics Endpoint (entitlement-guarded) ──── */

    public function test_pro_user_can_access_diagnostics(): void
    {
        $response = $this->actingAs($this->proUser)
            ->getJson('/api/health-score/diagnostics');

        $response->assertOk()
            ->assertJsonStructure([
                'success',
                'data' => [
                    'has_data',
                    'diagnostics' => [
                        '*' => ['key', 'label', 'value', 'score', 'recommendation'],
                    ],
                ],
            ]);
    }

    public function test_pro_user_with_no_financial_data_receives_unrated_diagnostics(): void
    {
        $response = $this->actingAs($this->proUser)
            ->getJson('/api/health-score/diagnostics');

        $response->assertOk()
            ->assertJson([
                'data' => [
                    'has_data' => false,
                ],
            ]);

        $dti = collect($response->json('data.diagnostics'))->firstWhere('key', 'debt_to_income');
        $this->assertSame(0, $dti['score']);
        $this->assertSame('No records', $dti['value']);
    }

    public function test_free_user_cannot_access_diagnostics(): void
    {
        $this->actingAs($this->freeUser)
            ->getJson('/api/health-score/diagnostics')
            ->assertStatus(403);
    }

    /* ──── Dashboard Integration ──── */

    public function test_dashboard_includes_health_diagnostics_enabled_flag(): void
    {
        $response = $this->actingAs($this->proUser)
            ->get(route('dashboard'));

        $response->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard')
                ->has('healthScore')
                ->where('healthDiagnosticsEnabled', true)
            );
    }

    public function test_dashboard_diagnostics_disabled_for_free_user(): void
    {
        $response = $this->actingAs($this->freeUser)
            ->get(route('dashboard'));

        $response->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard')
                ->has('healthScore')
                ->where('healthDiagnosticsEnabled', false)
            );
    }
}
