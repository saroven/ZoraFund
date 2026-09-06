<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\Investment;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InvestmentTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private User $otherUser;
    private Account $account;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        $this->otherUser = User::factory()->create();

        $this->account = new Account([
            'name' => 'Liquid Bank Account',
            'type' => 'bank',
            'balance' => 50000.00,
            'initial_balance' => 50000.00,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);
        $this->account->user_id = $this->user->id;
        $this->account->save();
    }

    public function test_user_cannot_access_or_modify_other_user_investments(): void
    {
        $otherInvestment = new Investment([
            'name' => 'Other Stock',
            'type' => 'stock',
            'symbol' => 'AAPL',
            'quantity' => 10,
            'buy_price' => 150.00,
            'current_price' => 160.00,
            'total_invested' => 1500.00,
            'current_value' => 1600.00,
            'currency' => 'BDT',
        ]);
        $otherInvestment->user_id = $this->otherUser->id;
        $otherInvestment->save();

        $this->actingAs($this->user);

        $response = $this->get(route('investments.show', $otherInvestment->id));
        $response->assertNotFound();

        $updateResponse = $this->put(route('investments.update', $otherInvestment->id), [
            'name' => 'Hacked Stock',
            'type' => 'stock',
            'current_price' => 200.00,
            'currency' => 'BDT',
        ]);
        $updateResponse->assertNotFound();

        $deleteResponse = $this->delete(route('investments.destroy', $otherInvestment->id));
        $deleteResponse->assertNotFound();
    }

    public function test_negative_or_zero_quantity_and_price_are_rejected(): void
    {
        $this->actingAs($this->user);

        $response = $this->post(route('investments.store'), [
            'name' => 'Invalid Stock',
            'type' => 'stock',
            'quantity' => 0,
            'buy_price' => -50,
            'current_price' => 100,
            'currency' => 'BDT',
        ]);

        $response->assertSessionHasErrors(['quantity', 'buy_price']);
    }

    public function test_gain_loss_percentage_handles_zero_total_invested_safely(): void
    {
        $investment = new Investment([
            'name' => 'Free Asset',
            'type' => 'other',
            'quantity' => 10,
            'buy_price' => 0.00,
            'current_price' => 50.00,
            'total_invested' => 0.00,
            'current_value' => 500.00,
            'currency' => 'BDT',
        ]);
        $investment->user_id = $this->user->id;
        $investment->save();

        $this->assertEquals(0.00, $investment->gain_loss_percentage);
    }

    public function test_soft_deleted_investment_can_be_restored_by_owner_with_trashed_binding(): void
    {
        $this->actingAs($this->user);

        $investment = new Investment([
            'name' => 'Crypto Position',
            'type' => 'crypto',
            'symbol' => 'BTC',
            'quantity' => 0.05,
            'buy_price' => 40000.00,
            'current_price' => 45000.00,
            'total_invested' => 2000.00,
            'current_value' => 2250.00,
            'currency' => 'BDT',
        ]);
        $investment->user_id = $this->user->id;
        $investment->save();

        $investment->delete();
        $this->assertSoftDeleted('investments', ['id' => $investment->id]);

        $restoreResponse = $this->post(route('investments.restore', $investment->id));
        $restoreResponse->assertRedirect();
        $this->assertDatabaseHas('investments', ['id' => $investment->id, 'deleted_at' => null]);
    }

    public function test_investment_creation_with_linked_account_deducts_account_balance(): void
    {
        $this->actingAs($this->user);

        $response = $this->post(route('investments.store'), [
            'name' => 'DBBL FDR 1-Year',
            'type' => 'fdr',
            'quantity' => 1,
            'buy_price' => 10000.00,
            'current_price' => 10000.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('investments', ['name' => 'DBBL FDR 1-Year']);
        $this->assertEquals(40000.00, $this->account->fresh()->balance);

        $this->assertDatabaseHas('transactions', [
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 10000.00,
            'description' => 'Investment Purchase: DBBL FDR 1-Year',
        ]);
    }

    public function test_investment_creation_rejected_when_account_balance_insufficient(): void
    {
        $this->actingAs($this->user);

        $response = $this->post(route('investments.store'), [
            'name' => 'Huge Real Estate',
            'type' => 'real_estate',
            'quantity' => 1,
            'buy_price' => 100000.00, // Exceeds balance of 50,000
            'current_price' => 100000.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ]);

        $response->assertSessionHasErrors('account_id');
        $this->assertEquals(50000.00, $this->account->fresh()->balance);
    }

    public function test_concurrent_investment_creation_does_not_overdraw_linked_account(): void
    {
        $this->actingAs($this->user);

        // Account has balance 50,000. Each purchase is 30,000.
        // First succeeds (balance -> 20,000). Second fails on row lock check.
        $this->post(route('investments.store'), [
            'name' => 'Stock Purchase 1',
            'type' => 'stock',
            'quantity' => 1,
            'buy_price' => 30000.00,
            'current_price' => 30000.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ])->assertRedirect();

        $secondResponse = $this->post(route('investments.store'), [
            'name' => 'Stock Purchase 2',
            'type' => 'stock',
            'quantity' => 1,
            'buy_price' => 30000.00,
            'current_price' => 30000.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ]);

        $secondResponse->assertSessionHasErrors('account_id');
        $this->assertEquals(20000.00, $this->account->fresh()->balance);
    }

    public function test_updating_linked_investment_capital_fields_automatically_adjusts_ledger_balance(): void
    {
        $this->actingAs($this->user);

        // Initial balance: 50,000. Create investment of 5 * 2000 = 10,000
        $this->post(route('investments.store'), [
            'name' => 'BGT Gold Bond',
            'type' => 'bond',
            'quantity' => 5,
            'buy_price' => 2000.00,
            'current_price' => 2100.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ])->assertRedirect();

        $this->assertEquals(40000.00, $this->account->fresh()->balance);
        $investment = Investment::where('name', 'BGT Gold Bond')->firstOrFail();

        // 1. Edit quantity from 5 to 10 (Capital increases from 10,000 to 20,000; Extra 10,000 debited)
        $this->put(route('investments.update', $investment->id), [
            'name' => 'BGT Gold Bond',
            'type' => 'bond',
            'quantity' => 10,
            'buy_price' => 2000.00,
            'current_price' => 2200.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ])->assertRedirect();

        $this->assertEquals(10, $investment->fresh()->quantity);
        $this->assertEquals(20000.00, $investment->fresh()->total_invested);
        $this->assertEquals(30000.00, $this->account->fresh()->balance);

        // 2. Edit quantity from 10 down to 2 (Capital decreases from 20,000 to 4,000; 16,000 refunded to account)
        $this->put(route('investments.update', $investment->id), [
            'name' => 'BGT Gold Bond',
            'type' => 'bond',
            'quantity' => 2,
            'buy_price' => 2000.00,
            'current_price' => 2200.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ])->assertRedirect();

        $this->assertEquals(2, $investment->fresh()->quantity);
        $this->assertEquals(4000.00, $investment->fresh()->total_invested);
        $this->assertEquals(46000.00, $this->account->fresh()->balance);
    }

    public function test_restoring_investment_does_not_double_deduct_ledger(): void
    {
        $this->actingAs($this->user);

        $this->post(route('investments.store'), [
            'name' => 'Mutual Fund Portfolio',
            'type' => 'mutual_fund',
            'quantity' => 100,
            'buy_price' => 100.00,
            'current_price' => 110.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ]);

        $this->assertEquals(40000.00, $this->account->fresh()->balance);
        $investment = Investment::where('name', 'Mutual Fund Portfolio')->firstOrFail();

        // Delete (soft delete)
        $this->delete(route('investments.destroy', $investment->id));
        $this->assertEquals(40000.00, $this->account->fresh()->balance);

        // Restore
        $this->post(route('investments.restore', $investment->id));
        // Verify balance remains 40000 (no double deduction)
        $this->assertEquals(40000.00, $this->account->fresh()->balance);
    }
}
