<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Transaction\Models\Category;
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
}
