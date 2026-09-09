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
}
