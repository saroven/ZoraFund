<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Budget\Models\Budget;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use App\Modules\Insight\Models\Insight;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\RecurringRule;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Tenant isolation contract tests.
 *
 * Each test authenticates as user B and touches user A's records.
 * Cross-user route bindings resolve to 404 via the BelongsToUser global
 * scope; forged foreign keys fail validation with 422 via scoped
 * Rule::exists. Explicit Gate::authorize / abort_if(403) calls are the
 * second layer and only trigger if scoping is ever bypassed.
 */
class TenantIsolationTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;
    private User $attacker;

    protected function setUp(): void
    {
        parent::setUp();
        $this->owner = User::factory()->create();
        $this->attacker = User::factory()->create();
    }

    private function ownerAccount(): Account
    {
        $account = new Account(['name' => 'Owner Bank', 'type' => 'bank', 'balance' => 100000]);
        $account->user_id = $this->owner->id;
        $account->save();

        return $account->refresh();
    }

    private function ownerCategory(): Category
    {
        $category = new Category(['name' => 'Groceries', 'type' => 'expense']);
        $category->user_id = $this->owner->id;
        $category->save();

        return $category->refresh();
    }

    public function test_cross_user_account_show_update_destroy_are_not_found(): void
    {
        $account = $this->ownerAccount();

        $this->actingAs($this->attacker)->get(route('accounts.show', $account->id))->assertNotFound();
        $this->actingAs($this->attacker)->put(route('accounts.update', $account->id), ['name' => 'Hijacked'])->assertNotFound();
        $this->actingAs($this->attacker)->delete(route('accounts.destroy', $account->id))->assertNotFound();

        $this->assertDatabaseHas('accounts', ['id' => $account->id, 'name' => 'Owner Bank']);
    }

    public function test_transaction_cannot_be_posted_to_victims_account(): void
    {
        $account = $this->ownerAccount();

        $response = $this->actingAs($this->attacker)->post(route('transactions.store'), [
            'account_id' => $account->id,
            'type' => 'debit',
            'amount' => 5000,
            'transaction_date' => now()->toDateString(),
            'description' => 'Theft attempt',
        ]);

        $response->assertRedirect();
        $response->assertSessionHasErrors('account_id');
        $this->assertDatabaseMissing('transactions', ['description' => 'Theft attempt']);
        $this->assertDatabaseHas('accounts', ['id' => $account->id, 'balance' => 100000]);
    }

    public function test_cross_user_transaction_update_destroy_are_not_found(): void
    {
        $transaction = new Transaction([
            'account_id' => $this->ownerAccount()->id,
            'type' => 'debit',
            'amount' => 1000,
            'transaction_date' => now()->toDateString(),
        ]);
        $transaction->user_id = $this->owner->id;
        $transaction->save();

        $this->actingAs($this->attacker)->put(route('transactions.update', $transaction->id), ['description' => 'Hijacked'])->assertNotFound();
        $this->actingAs($this->attacker)->delete(route('transactions.destroy', $transaction->id))->assertNotFound();
    }

    public function test_cross_user_recurring_rule_actions_are_not_found(): void
    {
        $rule = new RecurringRule([
            'account_id' => $this->ownerAccount()->id,
            'type' => 'debit',
            'amount' => 2000,
            'title' => 'Owner Rule',
            'frequency' => 'monthly',
            'status' => 'active',
            'start_date' => now()->toDateString(),
            'next_due_date' => now()->toDateString(),
        ]);
        $rule->user_id = $this->owner->id;
        $rule->save();

        $this->actingAs($this->attacker)->patch(route('recurring-rules.toggle', $rule->id))->assertNotFound();
        $this->actingAs($this->attacker)->post(route('recurring-rules.post-now', $rule->id))->assertNotFound();
        $this->actingAs($this->attacker)->delete(route('recurring-rules.destroy', $rule->id))->assertNotFound();
    }

    public function test_budget_cannot_target_victims_category(): void
    {
        $category = $this->ownerCategory();

        $response = $this->actingAs($this->attacker)->post(route('budgets.store'), [
            'category_id' => $category->id,
            'amount' => 99999,
            'month' => now()->format('Y-m'),
        ]);

        $response->assertRedirect();
        $response->assertSessionHasErrors('category_id');
        $this->assertDatabaseMissing('budgets', ['amount' => 99999]);
    }

    public function test_cross_user_goal_update_destroy_deposit_are_not_found(): void
    {
        $goal = new Goal(['name' => 'Owner Goal', 'target_amount' => 50000, 'current_amount' => 10000, 'status' => 'active']);
        $goal->user_id = $this->owner->id;
        $goal->save();

        $this->actingAs($this->attacker)->put(route('goals.update', $goal->id), ['name' => 'Hijacked'])->assertNotFound();
        $this->actingAs($this->attacker)->delete(route('goals.destroy', $goal->id))->assertNotFound();
        $this->actingAs($this->attacker)->post(route('goals.deposit', $goal->id), ['amount' => 5000])->assertNotFound();

        $this->assertDatabaseHas('goals', ['id' => $goal->id, 'current_amount' => 10000]);
    }

    public function test_cross_user_debt_update_destroy_payment_are_not_found(): void
    {
        $debt = new Debt(['name' => 'Owner Debt', 'type' => 'personal_loan', 'total_amount' => 30000, 'current_balance' => 20000, 'status' => 'active']);
        $debt->user_id = $this->owner->id;
        $debt->save();

        $this->actingAs($this->attacker)->put(route('debts.update', $debt->id), ['name' => 'Hijacked'])->assertNotFound();
        $this->actingAs($this->attacker)->delete(route('debts.destroy', $debt->id))->assertNotFound();
        $this->actingAs($this->attacker)->post(route('debts.payment', $debt->id), ['amount' => 1000])->assertNotFound();

        $this->assertDatabaseHas('debts', ['id' => $debt->id, 'current_balance' => 20000]);
    }

    public function test_cross_user_insight_read_destroy_are_not_found(): void
    {
        $insight = new Insight(['type' => 'low_balance', 'title' => 'Owner insight', 'description' => 'Private', 'severity' => 'warning']);
        $insight->user_id = $this->owner->id;
        $insight->save();

        $this->actingAs($this->attacker)->patch(route('insights.read', $insight->id))->assertNotFound();
        $this->actingAs($this->attacker)->delete(route('insights.destroy', $insight->id))->assertNotFound();
    }

    public function test_unverified_user_cannot_reach_verified_app_routes(): void
    {
        $unverified = User::factory()->unverified()->create();

        $this->actingAs($unverified)->get(route('dashboard'))->assertRedirect(route('verification.notice'));
        $this->actingAs($unverified)->get(route('accounts.index'))->assertRedirect(route('verification.notice'));
    }
}
