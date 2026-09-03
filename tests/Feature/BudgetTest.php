<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Budget\Models\Budget;
use App\Modules\Transaction\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BudgetTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_access_budgets_index_page(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get(route('budgets.index'));

        $response->assertStatus(200);
    }

    public function test_user_can_create_or_update_category_budget_target(): void
    {
        $user = User::factory()->create();
        $category = Category::create([
            'user_id' => $user->id,
            'type' => 'expense',
            'name' => 'Groceries',
        ]);

        $response = $this->actingAs($user)->post(route('budgets.store'), [
            'category_id' => $category->id,
            'amount' => 15000,
            'month' => '2026-09',
            'notes' => 'Monthly grocery limit',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('budgets', [
            'user_id' => $user->id,
            'category_id' => $category->id,
            'amount' => 15000,
            'month' => '2026-09',
        ]);
    }

    public function test_user_can_delete_category_budget_target(): void
    {
        $user = User::factory()->create();
        $category = Category::create([
            'user_id' => $user->id,
            'type' => 'expense',
            'name' => 'Utilities',
        ]);

        $budget = Budget::create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'amount' => 5000,
            'month' => '2026-09',
        ]);

        $response = $this->actingAs($user)->delete(route('budgets.destroy', $budget->id));

        $response->assertRedirect();
        $this->assertSoftDeleted('budgets', [
            'id' => $budget->id,
        ]);
    }
}
