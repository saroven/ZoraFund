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
            'symbol' => 'STK1',
            'quantity' => 1,
            'buy_price' => 30000.00,
            'current_price' => 30000.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ])->assertRedirect();

        $secondResponse = $this->post(route('investments.store'), [
            'name' => 'Stock Purchase 2',
            'type' => 'stock',
            'symbol' => 'STK2',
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
            'symbol' => 'BND',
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
            'symbol' => 'BND',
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
            'symbol' => 'BND',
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
            'symbol' => 'MF',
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

    public function test_buying_additional_lot_of_existing_symbol_creates_independent_row(): void
    {
        $this->actingAs($this->user);

        // Lot 1 purchase
        $this->post(route('investments.store'), [
            'name' => 'Grameenphone Ltd',
            'type' => 'stock',
            'symbol' => 'GP',
            'quantity' => 100,
            'buy_price' => 250.00,
            'current_price' => 280.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ])->assertRedirect();

        // Lot 2 purchase of same symbol
        $this->post(route('investments.store'), [
            'name' => 'Grameenphone Ltd',
            'type' => 'stock',
            'symbol' => 'GP',
            'quantity' => 50,
            'buy_price' => 300.00,
            'current_price' => 280.00,
            'currency' => 'BDT',
            'account_id' => $this->account->id,
        ])->assertRedirect();

        $lots = Investment::where('user_id', $this->user->id)->where('symbol', 'GP')->get();
        $this->assertCount(2, $lots);

        $this->assertEquals(100, $lots[0]->quantity);
        $this->assertEquals(250.00, $lots[0]->buy_price);

        $this->assertEquals(50, $lots[1]->quantity);
        $this->assertEquals(300.00, $lots[1]->buy_price);
    }

    public function test_grouped_summary_correctly_aggregates_multiple_lots_of_same_symbol(): void
    {
        $this->actingAs($this->user);

        // Lot 1: 100 units @ 200 = 20,000 invested (current price 250 => valuation 25,000)
        Investment::create([
            'user_id' => $this->user->id,
            'name' => 'GP',
            'type' => 'stock',
            'symbol' => 'GP',
            'quantity' => 100,
            'buy_price' => 200.00,
            'current_price' => 250.00,
            'total_invested' => 20000.00,
            'current_value' => 25000.00,
            'currency' => 'BDT',
        ]);

        // Lot 2: 100 units @ 300 = 30,000 invested (current price 250 => valuation 25,000)
        Investment::create([
            'user_id' => $this->user->id,
            'name' => 'GP',
            'type' => 'stock',
            'symbol' => 'GP',
            'quantity' => 100,
            'buy_price' => 300.00,
            'current_price' => 250.00,
            'total_invested' => 30000.00,
            'current_value' => 25000.00,
            'currency' => 'BDT',
        ]);

        /** @var \App\Modules\Investment\Services\InvestmentService $service */
        $service = app(\App\Modules\Investment\Services\InvestmentService::class);
        $grouped = $service->getHoldingsGroupedBySymbol();

        $gpGroup = $grouped->firstWhere('symbol', 'GP');
        $this->assertNotNull($gpGroup);
        $this->assertTrue($gpGroup['is_grouped']);
        $this->assertEquals(200, $gpGroup['quantity']);
        $this->assertEquals(250.00, $gpGroup['buy_price']); // Weighted avg: 50,000 / 200 = 250
        $this->assertEquals(50000.00, $gpGroup['total_invested']);
        $this->assertEquals(50000.00, $gpGroup['current_value']);
        $this->assertEquals(2, $gpGroup['lot_count']);
    }

    public function test_deleting_one_lot_does_not_affect_sibling_lots_of_same_symbol(): void
    {
        $this->actingAs($this->user);

        $lot1 = Investment::create([
            'user_id' => $this->user->id,
            'name' => 'Bitcoin',
            'type' => 'crypto',
            'symbol' => 'BTC',
            'quantity' => 0.5,
            'buy_price' => 50000.00,
            'current_price' => 60000.00,
            'total_invested' => 25000.00,
            'current_value' => 30000.00,
            'currency' => 'BDT',
        ]);

        $lot2 = Investment::create([
            'user_id' => $this->user->id,
            'name' => 'Bitcoin',
            'type' => 'crypto',
            'symbol' => 'BTC',
            'quantity' => 0.2,
            'buy_price' => 55000.00,
            'current_price' => 60000.00,
            'total_invested' => 11000.00,
            'current_value' => 12000.00,
            'currency' => 'BDT',
        ]);

        $this->delete(route('investments.destroy', $lot1->id))->assertRedirect();

        $this->assertSoftDeleted('investments', ['id' => $lot1->id]);
        $this->assertDatabaseHas('investments', ['id' => $lot2->id, 'deleted_at' => null]);
    }

    public function test_symbol_keyed_show_route_returns_all_lots_and_aggregate_for_owned_symbol(): void
    {
        $this->actingAs($this->user);

        Investment::create([
            'user_id' => $this->user->id,
            'name' => 'Apex Footwear',
            'type' => 'stock',
            'symbol' => 'APEX',
            'quantity' => 50,
            'buy_price' => 200.00,
            'current_price' => 220.00,
            'total_invested' => 10000.00,
            'current_value' => 11000.00,
            'currency' => 'BDT',
        ]);

        $response = $this->get(route('investments.holdings.show', ['type' => 'stock', 'symbol' => 'APEX']));
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Investments/Show')
            ->where('is_grouped', true)
            ->where('aggregate.symbol', 'APEX')
            ->where('aggregate.quantity', 50)
            ->has('lots', 1)
        );
    }

    public function test_symbol_keyed_show_route_excludes_other_users_lots(): void
    {
        $this->actingAs($this->user);

        Investment::create([
            'user_id' => $this->otherUser->id,
            'name' => 'Secret Stock',
            'type' => 'stock',
            'symbol' => 'SECRET',
            'quantity' => 100,
            'buy_price' => 50.00,
            'current_price' => 60.00,
            'total_invested' => 5000.00,
            'current_value' => 6000.00,
            'currency' => 'BDT',
        ]);

        $response = $this->get(route('investments.holdings.show', ['type' => 'stock', 'symbol' => 'SECRET']));
        $response->assertNotFound();
    }

    public function test_null_symbol_asset_types_are_not_grouped_by_name(): void
    {
        $this->actingAs($this->user);

        Investment::create([
            'user_id' => $this->user->id,
            'name' => 'FDR - City Bank',
            'type' => 'fdr',
            'symbol' => null,
            'quantity' => 1,
            'buy_price' => 100000.00,
            'current_price' => 100000.00,
            'total_invested' => 100000.00,
            'current_value' => 100000.00,
            'currency' => 'BDT',
        ]);

        Investment::create([
            'user_id' => $this->user->id,
            'name' => 'FDR - City Bank',
            'type' => 'fdr',
            'symbol' => null,
            'quantity' => 1,
            'buy_price' => 200000.00,
            'current_price' => 200000.00,
            'total_invested' => 200000.00,
            'current_value' => 200000.00,
            'currency' => 'BDT',
        ]);

        /** @var \App\Modules\Investment\Services\InvestmentService $service */
        $service = app(\App\Modules\Investment\Services\InvestmentService::class);
        $grouped = $service->getHoldingsGroupedBySymbol();

        // 2 separate FDR items, not merged into 1 group
        $fdrHoldings = $grouped->where('type', 'fdr');
        $this->assertCount(2, $fdrHoldings);
        $this->assertFalse($fdrHoldings->first()['is_grouped']);
    }

    public function test_single_lot_show_route_returns_correct_investment_for_non_grouped_type(): void
    {
        $this->actingAs($this->user);

        $fdr = Investment::create([
            'user_id' => $this->user->id,
            'name' => 'DBBL FDR 5-Year',
            'type' => 'fdr',
            'quantity' => 1,
            'buy_price' => 50000.00,
            'current_price' => 55000.00,
            'total_invested' => 50000.00,
            'current_value' => 55000.00,
            'currency' => 'BDT',
        ]);

        $response = $this->get(route('investments.show', $fdr->id));
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Investments/Show')
            ->where('is_grouped', false)
            ->where('investment.name', 'DBBL FDR 5-Year')
        );
    }

    public function test_symbol_required_for_groupable_asset_types(): void
    {
        $this->actingAs($this->user);

        $response = $this->post(route('investments.store'), [
            'name' => 'Apple Inc',
            'type' => 'stock', // Stock is a groupable type, requires symbol
            'symbol' => '',
            'quantity' => 10,
            'buy_price' => 150.00,
            'current_price' => 150.00,
            'currency' => 'BDT',
        ]);

        $response->assertSessionHasErrors('symbol');
    }
}
