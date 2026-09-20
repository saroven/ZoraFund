<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Account\Models\Account;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GoalApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_create_goal_and_make_deposit(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Savings Account',
            'type' => 'bank',
            'initial_balance' => 100000,
            'balance' => 100000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);

        $goalResponse = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/goals', [
                'name' => 'Emergency Fund',
                'target_amount' => 50000,
                'target_date' => now()->addMonths(6)->toDateString(),
                'color' => '#10B981',
            ]);

        $goalResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'name' => 'Emergency Fund',
                    'target_amount' => 50000,
                    'current_amount' => 0,
                    'progress_percentage' => 0,
                ],
            ]);

        $goalId = $goalResponse->json('data.id');

        // Deposit funds from account
        $depositResponse = $this->actingAs($user, 'sanctum')
            ->postJson("/api/v1/goals/{$goalId}/deposit", [
                'amount' => 20000,
                'account_id' => $account->id,
            ]);

        $depositResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'current_amount' => 20000,
                    'progress_percentage' => 40,
                ],
            ]);

        // Virtual envelope allocation: physical account balance is untouched.
        $this->assertEquals(100000, (float) $account->fresh()->balance);
    }
}
