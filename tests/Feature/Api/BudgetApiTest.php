<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Budget\Models\Budget;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BudgetApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_set_and_view_budget(): void
    {
        $user = User::factory()->create();

        $category = Category::create([
            'user_id' => $user->id,
            'name' => 'Entertainment',
            'type' => 'expense',
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/budgets', [
                'category_id' => $category->id,
                'amount' => 15000,
                'month' => now()->format('Y-m'),
                'notes' => 'Monthly movie and games limit',
            ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'amount' => 15000,
                    'month' => now()->format('Y-m'),
                ],
            ]);

        $indexResponse = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/budgets?month='.now()->format('Y-m'));

        $indexResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'total_budgeted' => 15000,
                ],
            ]);
    }

    public function test_user_can_view_budget_detail_by_budget_id(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Main Checking',
            'type' => 'bank',
            'balance' => 50000,
            'currency' => 'USD',
        ]);

        $category = Category::create([
            'user_id' => $user->id,
            'name' => 'Groceries',
            'type' => 'expense',
            'color' => '#10B981',
        ]);

        $month = now()->format('Y-m');

        // Create budget
        $budget = Budget::create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'amount' => 10000,
            'month' => $month,
            'notes' => 'Weekly grocery runs',
        ]);

        // Create debit transactions
        Transaction::create([
            'user_id' => $user->id,
            'account_id' => $account->id,
            'category_id' => $category->id,
            'type' => 'debit',
            'amount' => 3500,
            'transaction_date' => now()->startOfMonth()->addDays(2),
            'description' => 'Supermarket Run',
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->getJson("/api/v1/budgets/{$budget->id}");

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => $budget->id,
                    'category_id' => $category->id,
                    'month' => $month,
                    'budget_amount' => 10000,
                    'spent_amount' => 3500,
                    'remaining' => 6500,
                    'percentage' => 35,
                    'status' => 'good',
                    'notes' => 'Weekly grocery runs',
                ],
            ]);

        $data = $response->json('data');
        $this->assertArrayHasKey('pacing', $data);
        $this->assertArrayHasKey('safe_daily_spend', $data['pacing']);
        $this->assertArrayHasKey('history', $data);
        $this->assertCount(6, $data['history']);
        $this->assertArrayHasKey('recent_transactions', $data);
        $this->assertCount(1, $data['recent_transactions']);
        $this->assertEquals('Supermarket Run', $data['recent_transactions'][0]['description']);
    }

    public function test_user_can_view_budget_detail_by_category_id(): void
    {
        $user = User::factory()->create();

        $category = Category::create([
            'user_id' => $user->id,
            'name' => 'Coffee',
            'type' => 'expense',
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->getJson("/api/v1/budgets/category/{$category->id}?month=".now()->format('Y-m'));

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'category_id' => $category->id,
                    'budget_amount' => 0,
                    'status' => 'unbudgeted',
                ],
            ]);
    }

    public function test_user_cannot_view_another_users_budget(): void
    {
        $user1 = User::factory()->create();
        $user2 = User::factory()->create();

        $category = Category::create([
            'user_id' => $user1->id,
            'name' => 'Confidential',
            'type' => 'expense',
        ]);

        $budget = Budget::create([
            'user_id' => $user1->id,
            'category_id' => $category->id,
            'amount' => 50000,
            'month' => now()->format('Y-m'),
        ]);

        $response = $this->actingAs($user2, 'sanctum')
            ->getJson("/api/v1/budgets/{$budget->id}");

        $response->assertStatus(404);
    }
}
