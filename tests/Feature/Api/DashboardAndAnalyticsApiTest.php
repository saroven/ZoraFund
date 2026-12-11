<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Insight\Models\Insight;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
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

    public function test_dashboard_category_breakdown_returns_canonical_rows_for_real_spending(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Main Bank',
            'type' => 'bank',
            'initial_balance' => 50000,
            'balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        $groceries = new Category(['name' => 'Groceries', 'type' => 'expense', 'color' => '#10B981']);
        $groceries->user_id = $user->id;
        $groceries->save();

        $today = now()->toDateString();

        $foodTx = new Transaction([
            'account_id' => $account->id,
            'category_id' => $groceries->id,
            'type' => 'debit',
            'amount' => 1500,
            'transaction_date' => $today,
            'description' => 'Weekly groceries',
        ]);
        $foodTx->user_id = $user->id;
        $foodTx->save();

        $uncategorizedTx = new Transaction([
            'account_id' => $account->id,
            'category_id' => null,
            'type' => 'debit',
            'amount' => 500,
            'transaction_date' => $today,
            'description' => 'Street food',
        ]);
        $uncategorizedTx->user_id = $user->id;
        $uncategorizedTx->save();

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/dashboard');

        $response->assertStatus(200);

        $breakdown = $response->json('data.category_breakdown');

        $this->assertIsArray($breakdown);
        $this->assertCount(2, $breakdown);

        // Single source of truth: exact canonical keys, no legacy aliases.
        foreach ($breakdown as $row) {
            $this->assertSame(
                ['category_id', 'category_name', 'category_color', 'total'],
                array_keys($row)
            );
        }

        // Sorted desc by total: Groceries first, Uncategorized second.
        $this->assertSame($groceries->id, $breakdown[0]['category_id']);
        $this->assertSame('Groceries', $breakdown[0]['category_name']);
        $this->assertSame('#10B981', $breakdown[0]['category_color']);
        $this->assertEquals(1500, $breakdown[0]['total']);

        $this->assertNull($breakdown[1]['category_id']);
        $this->assertSame('Uncategorized', $breakdown[1]['category_name']);
        $this->assertSame('#6B7280', $breakdown[1]['category_color']);
        $this->assertEquals(500, $breakdown[1]['total']);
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
                'success',
                'data' => [
                    'composite',
                    'grade',
                ],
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
