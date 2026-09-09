<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Insight\Models\Insight;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardAndAnalyticsApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_fetch_mobile_dashboard_payload(): void
    {
        $user = User::factory()->create();

        Account::create([
            'user_id' => $user->id,
            'name' => 'Main Bank',
            'type' => 'bank',
            'initial_balance' => 50000,
            'balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/dashboard');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'net_worth' => 50000,
                    'liquid_assets' => 50000,
                ],
            ])
            ->assertJsonStructure([
                'success',
                'data' => [
                    'net_worth',
                    'liquid_assets',
                    'monthly_totals',
                    'recent_transactions',
                    'goals_summary',
                    'active_goals',
                    'debt_summary',
                    'upcoming_recurring',
                    'health_score',
                ],
            ]);
    }

    public function test_user_can_fetch_health_score_and_insights(): void
    {
        $user = User::factory()->create();

        Insight::create([
            'user_id' => $user->id,
            'type' => 'high_spending',
            'severity' => 'warning',
            'title' => 'High Spending Alert',
            'description' => 'You spent 30% more than usual this week.',
            'is_read' => false,
        ]);

        // Health score
        $healthResponse = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/health-score');

        $healthResponse->assertStatus(200)
            ->assertJsonStructure([
                'composite',
                'grade',
            ]);

        // Insights list
        $insightsResponse = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/insights');

        $insightsResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'summary' => [
                        'unread' => 1,
                    ],
                ],
            ]);
    }
}
