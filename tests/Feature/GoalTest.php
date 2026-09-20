<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Goal\Models\Goal;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GoalTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    public function test_user_can_view_goals_index_page(): void
    {
        Goal::create([
            'user_id' => $this->user->id,
            'name' => 'Emergency Fund',
            'target_amount' => 100000,
            'current_amount' => 25000,
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->get(route('goals.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Goals/Index')
            ->has('goals', 1)
            ->has('summary')
        );
    }

    public function test_user_can_create_a_savings_goal(): void
    {
        $payload = [
            'name' => 'New Car Fund',
            'description' => 'Saving for a hybrid electric car',
            'target_amount' => 500000,
            // Opening balance is ledger-owned: even if sent, create starts at
            // zero/active — savings only enter via deposits from an account.
            'current_amount' => 50000,
            'target_date' => now()->addMonths(12)->toDateString(),
            'priority' => 'high',
        ];

        $response = $this->actingAs($this->user)->post(route('goals.store'), $payload);

        $response->assertRedirect();
        $this->assertDatabaseHas('goals', [
            'user_id' => $this->user->id,
            'name' => 'New Car Fund',
            'target_amount' => 500000,
            'current_amount' => 0,
            'status' => 'active',
            'priority' => 'high',
        ]);
    }

    public function test_user_can_deposit_funds_to_a_goal(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Main',
            'type' => 'bank',
            'balance' => 50000,
            'initial_balance' => 50000,
        ]);
        $goal = Goal::create([
            'user_id' => $this->user->id,
            'name' => 'Vacation Trip',
            'target_amount' => 10000,
            'current_amount' => 4000,
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('goals.deposit', $goal->id), [
            'amount' => 2000,
            'account_id' => $account->id,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('goals', [
            'id' => $goal->id,
            'current_amount' => 6000,
            'status' => 'active',
        ]);
        // Virtual envelope allocation: physical balance untouched + allocation tx recorded.
        $this->assertDatabaseHas('accounts', ['id' => $account->id, 'balance' => 50000]);
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'type' => 'debit',
            'amount' => 2000,
        ]);
    }

    public function test_goal_auto_completes_when_deposit_meets_target(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Main',
            'type' => 'bank',
            'balance' => 200000,
            'initial_balance' => 200000,
        ]);
        $goal = Goal::create([
            'user_id' => $this->user->id,
            'name' => 'Laptop Fund',
            'target_amount' => 150000,
            'current_amount' => 140000,
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('goals.deposit', $goal->id), [
            'amount' => 15000,
            'account_id' => $account->id,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('goals', [
            'id' => $goal->id,
            'current_amount' => 150000,
            'status' => 'completed',
        ]);
    }

    public function test_user_can_delete_a_goal(): void
    {
        $goal = Goal::create([
            'user_id' => $this->user->id,
            'name' => 'Old Goal',
            'target_amount' => 5000,
            'current_amount' => 1000,
        ]);

        $response = $this->actingAs($this->user)->delete(route('goals.destroy', $goal->id));

        $response->assertRedirect();
        $this->assertSoftDeleted('goals', [
            'id' => $goal->id,
        ]);
    }
}
