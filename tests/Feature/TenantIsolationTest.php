<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use App\Modules\Insight\Models\Insight;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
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

    public function test_cross_user_mark_all_read_does_not_affect_victims_insights(): void
    {
        $insight = new Insight(['type' => 'low_balance', 'title' => 'Owner insight', 'description' => 'Private', 'severity' => 'warning', 'is_read' => false]);
        $insight->user_id = $this->owner->id;
        $insight->save();

        $this->actingAs($this->attacker)->post(route('insights.mark-all-read'))->assertRedirect();

        // Victim's insight must remain unread
        $this->assertFalse($insight->fresh()->is_read);
    }

    public function test_unverified_user_cannot_reach_verified_app_routes(): void
    {
        $unverified = User::factory()->unverified()->create();

        $this->actingAs($unverified)->get(route('dashboard'))->assertRedirect(route('verification.notice'));
        $this->actingAs($unverified)->get(route('accounts.index'))->assertRedirect(route('verification.notice'));
    }

    public function test_cross_user_recurring_transaction_routes_are_not_found(): void
    {
        $recurring = new RecurringTransaction([
            'name' => 'Owner Subscription',
            'type' => 'expense',
            'amount' => 50,
            'frequency' => 'monthly',
            'next_due_date' => now()->toDateString(),
            'status' => 'active',
        ]);
        $recurring->user_id = $this->owner->id;
        $recurring->save();

        $this->actingAs($this->attacker)->put(route('recurring.update', $recurring->id), ['name' => 'Hijacked'])->assertNotFound();
        $this->actingAs($this->attacker)->delete(route('recurring.destroy', $recurring->id))->assertNotFound();
        $this->actingAs($this->attacker)->post(route('recurring.settle', $recurring->id))->assertNotFound();
        $this->actingAs($this->attacker)->patch(route('recurring.toggle-status', $recurring->id))->assertNotFound();
        $this->actingAs($this->attacker)->get(route('recurring.history', $recurring->id))->assertNotFound();
    }

    public function test_recurring_transaction_cannot_target_victims_account_or_destination_account(): void
    {
        $victimAccount = $this->ownerAccount();

        $response = $this->actingAs($this->attacker)->post(route('recurring.store'), [
            'type' => 'transfer',
            'name' => 'Forged Recurring Transfer',
            'amount' => 500,
            'frequency' => 'monthly',
            'next_due_date' => now()->toDateString(),
            'auto_record' => true,
            'account_id' => $victimAccount->id,
        ]);

        $response->assertRedirect();
        $response->assertSessionHasErrors('account_id');
        $this->assertDatabaseMissing('recurring_transactions', ['name' => 'Forged Recurring Transfer']);
    }

    public function test_cross_user_category_destroy_and_system_category_destroy(): void
    {
        $ownerCat = $this->ownerCategory();
        $systemCat = Category::where('is_system', true)->first() ?? Category::create(['name' => 'SysCat', 'type' => 'expense', 'is_system' => true]);

        // Cross-user deletion is scoped to user, returns error flash or not found
        $this->actingAs($this->attacker)->delete(route('categories.destroy', $ownerCat->id))->assertRedirect();
        $this->assertDatabaseHas('categories', ['id' => $ownerCat->id]);

        // System category deletion is forbidden (403 via CategoryPolicy)
        $this->actingAs($this->owner)->delete(route('categories.destroy', $systemCat->id))->assertForbidden();
    }

    public function test_goal_deposit_cannot_fund_from_victims_account(): void
    {
        $attackerGoal = new Goal(['name' => 'Attacker Goal', 'target_amount' => 10000, 'current_amount' => 0, 'status' => 'active']);
        $attackerGoal->user_id = $this->attacker->id;
        $attackerGoal->save();

        $victimAccount = $this->ownerAccount();

        $response = $this->actingAs($this->attacker)->post(route('goals.deposit', $attackerGoal->id), [
            'amount' => 500,
            'account_id' => $victimAccount->id,
        ]);

        $response->assertRedirect();
        $response->assertSessionHasErrors('account_id');
        $this->assertDatabaseHas('accounts', ['id' => $victimAccount->id, 'balance' => 100000]);
    }

    public function test_debt_payment_and_store_cannot_link_to_victims_account(): void
    {
        $victimAccount = $this->ownerAccount();

        // 1. Forged debt store
        $storeResponse = $this->actingAs($this->attacker)->post(route('debts.store'), [
            'name' => 'Forged Loan',
            'type' => 'personal_loan',
            'total_amount' => 5000,
            'account_id' => $victimAccount->id,
        ]);
        $storeResponse->assertRedirect();
        $storeResponse->assertSessionHasErrors('account_id');

        // 2. Forged debt payment
        $attackerDebt = new Debt(['name' => 'Attacker Debt', 'type' => 'personal_loan', 'total_amount' => 5000, 'current_balance' => 5000, 'status' => 'active']);
        $attackerDebt->user_id = $this->attacker->id;
        $attackerDebt->save();

        $paymentResponse = $this->actingAs($this->attacker)->post(route('debts.payment', $attackerDebt->id), [
            'amount' => 1000,
            'account_id' => $victimAccount->id,
        ]);
        $paymentResponse->assertRedirect();
        $paymentResponse->assertSessionHasErrors('account_id');
        $this->assertDatabaseHas('accounts', ['id' => $victimAccount->id, 'balance' => 100000]);
    }

    public function test_csv_import_cannot_target_victims_account(): void
    {
        $victimAccount = $this->ownerAccount();
        $file = UploadedFile::fake()->createWithContent('test.csv', "Date,Type,Amount,Description\n2026-09-01,debit,100,Test\n");

        $response = $this->actingAs($this->attacker)->post(route('transactions.import'), [
            'account_id' => $victimAccount->id,
            'csv_file' => $file,
        ]);

        $response->assertRedirect();
        $response->assertSessionHasErrors('account_id');
    }

    public function test_transfer_transaction_cannot_send_funds_to_victims_destination_account(): void
    {
        $attackerAccount = new Account(['name' => 'Attacker Wallet', 'type' => 'wallet', 'balance' => 5000]);
        $attackerAccount->user_id = $this->attacker->id;
        $attackerAccount->save();

        $victimAccount = $this->ownerAccount();

        $response = $this->actingAs($this->attacker)->post(route('transactions.store'), [
            'account_id' => $attackerAccount->id,
            'to_account_id' => $victimAccount->id,
            'type' => 'transfer',
            'amount' => 1000,
            'transaction_date' => now()->toDateString(),
        ]);

        $response->assertRedirect();
        $response->assertSessionHasErrors('to_account_id');
        $this->assertDatabaseHas('accounts', ['id' => $victimAccount->id, 'balance' => 100000]);
    }
}
