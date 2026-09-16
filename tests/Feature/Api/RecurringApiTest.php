<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RecurringApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_manage_recurring_transactions(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Salary Checking',
            'type' => 'bank',
            'initial_balance' => 50000,
            'balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);

        $category = Category::create([
            'user_id' => $user->id,
            'name' => 'Utilities',
            'type' => 'expense',
        ]);

        $createResponse = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/recurring', [
                'account_id' => $account->id,
                'category_id' => $category->id,
                'name' => 'Internet Bill',
                'description' => 'Monthly optical fiber connection',
                'type' => 'expense',
                'amount' => 1500,
                'frequency' => 'monthly',
                'next_due_date' => now()->addDays(5)->toDateString(),
            ]);

        $createResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'name' => 'Internet Bill',
                    'amount' => 1500,
                ],
            ]);

        $recurringId = $createResponse->json('data.id');

        // Settle manually while active
        $settleResponse = $this->actingAs($user, 'sanctum')
            ->postJson("/api/v1/recurring/{$recurringId}/settle", [
                'account_id' => $account->id,
                'settle_date' => now()->toDateString(),
            ]);

        $settleResponse->assertStatus(200)
            ->assertJson(['success' => true]);

        // Toggle status (active -> paused)
        $toggleResponse = $this->actingAs($user, 'sanctum')
            ->patchJson("/api/v1/recurring/{$recurringId}/toggle");

        $toggleResponse->assertStatus(200)
            ->assertJson(['success' => true]);
    }

    public function test_user_can_retrieve_subscription_audit(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Main Account',
            'type' => 'bank',
            'initial_balance' => 100000,
            'balance' => 100000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);

        $category = Category::create([
            'user_id' => $user->id,
            'name' => 'Subscriptions',
            'type' => 'expense',
        ]);

        // Unauthenticated check
        $this->getJson('/api/v1/recurring/audit')->assertStatus(401);

        // Create 2 recurring expenses
        $this->actingAs($user, 'sanctum')->postJson('/api/v1/recurring', [
            'account_id' => $account->id,
            'category_id' => $category->id,
            'name' => 'Netflix 4K',
            'type' => 'expense',
            'amount' => 1200,
            'frequency' => 'monthly',
            'next_due_date' => now()->addDays(10)->toDateString(),
        ])->assertStatus(201);

        $this->actingAs($user, 'sanctum')->postJson('/api/v1/recurring', [
            'account_id' => $account->id,
            'category_id' => $category->id,
            'name' => 'Spotify Family',
            'type' => 'expense',
            'amount' => 600,
            'frequency' => 'monthly',
            'next_due_date' => now()->addDays(12)->toDateString(),
        ])->assertStatus(201);

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/recurring/audit');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'subscription_count' => 2,
                    'monthly_burn' => 1800,
                    'annual_burn' => 21600,
                    'stale_count' => 0,
                ],
            ])
            ->assertJsonStructure([
                'success',
                'data' => [
                    'subscription_count',
                    'monthly_burn',
                    'annual_burn',
                    'paid_last_90d',
                    'stale_count',
                    'subscriptions' => [
                        '*' => [
                            'id',
                            'name',
                            'amount',
                            'frequency',
                            'monthly_amount',
                            'yearly_amount',
                            'next_due_date',
                            'last_paid_date',
                            'settlements_90d',
                            'paid_90d',
                            'account_name',
                            'category_name',
                            'stale',
                            'top_spend',
                        ],
                    ],
                ],
            ]);

        $subscriptions = $response->json('data.subscriptions');
        $this->assertCount(2, $subscriptions);
        $this->assertTrue($subscriptions[0]['top_spend']);
        $this->assertTrue($subscriptions[1]['top_spend']);
    }

    public function test_user_can_batch_pause_stale_subscriptions_via_api(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Main Checking',
            'type' => 'bank',
            'initial_balance' => 50000,
            'balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);

        $category = Category::create([
            'user_id' => $user->id,
            'name' => 'Entertainment',
            'type' => 'expense',
        ]);

        // Unauthenticated check
        $this->postJson('/api/v1/recurring/audit/pause-stale')->assertStatus(401);

        // Create a stale subscription (last paid >90d ago)
        $stale = \App\Modules\Recurring\Models\RecurringTransaction::create([
            'user_id' => $user->id,
            'account_id' => $account->id,
            'category_id' => $category->id,
            'name' => 'Dormant Gym Membership',
            'type' => 'expense',
            'amount' => 2500,
            'frequency' => 'monthly',
            'status' => 'active',
            'next_due_date' => now()->addDays(5)->toDateString(),
            'last_paid_date' => now()->subDays(100)->toDateString(),
        ]);

        // Create an active fresh subscription
        $active = \App\Modules\Recurring\Models\RecurringTransaction::create([
            'user_id' => $user->id,
            'account_id' => $account->id,
            'category_id' => $category->id,
            'name' => 'Active Fiber',
            'type' => 'expense',
            'amount' => 1500,
            'frequency' => 'monthly',
            'status' => 'active',
            'next_due_date' => now()->addDays(5)->toDateString(),
            'last_paid_date' => now()->subDays(10)->toDateString(),
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/recurring/audit/pause-stale');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'paused_count' => 1,
                ],
            ]);

        $this->assertSame('paused', $stale->fresh()->status);
        $this->assertSame('active', $active->fresh()->status);
    }
}

