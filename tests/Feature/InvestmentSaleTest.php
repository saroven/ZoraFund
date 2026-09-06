<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\Investment;
use App\Modules\Investment\Models\InvestmentSale;
use App\Modules\Investment\Services\InvestmentSaleService;
use App\Modules\Investment\Services\InvestmentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InvestmentSaleTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private Account $account;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        $this->account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Primary Bank Account',
            'type' => 'bank',
            'balance' => 50000.00,
            'currency' => 'BDT',
        ]);
    }

    public function test_full_lot_sale_credits_account_and_computes_realized_gain_correctly(): void
    {
        $this->actingAs($this->user);

        // Buy 10 units @ 1,000 = 10,000 capital. Balance decreases 50,000 -> 40,000
        $lot = Investment::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'name' => 'Apex Stock Lot',
            'type' => 'stock',
            'symbol' => 'APEX',
            'quantity' => 10,
            'buy_price' => 1000.00,
            'current_price' => 1200.00,
            'total_invested' => 10000.00,
            'current_value' => 12000.00,
            'currency' => 'BDT',
            'purchase_date' => '2026-01-01',
        ]);

        $this->account->update(['balance' => 40000.00]);

        // Sell all 10 units @ 1,500 = 15,000 gross proceeds.
        $response = $this->post(route('investments.sales.store', $lot->id), [
            'quantity_sold' => 10,
            'sell_price' => 1500.00,
            'credit_account_id' => $this->account->id,
            'sell_date' => '2026-02-01',
            'notes' => 'Liquidated full position',
        ]);

        $response->assertRedirect();

        // 1. Account balance credited by 15,000 gross proceeds (40,000 -> 55,000)
        $this->assertEquals(55000.00, $this->account->fresh()->balance);

        // 2. InvestmentSale record created with exact realization numbers
        $sale = InvestmentSale::where('investment_id', $lot->id)->firstOrFail();
        $this->assertEquals(10.0, (float) $sale->quantity_sold);
        $this->assertEquals(1500.00, (float) $sale->sell_price);
        $this->assertEquals(15000.00, (float) $sale->gross_proceeds);
        $this->assertEquals(10000.00, (float) $sale->cost_basis);
        $this->assertEquals(5000.00, (float) $sale->realized_gain);
        $this->assertEquals(50.00, (float) $sale->realized_gain_percentage);

        // 3. Original lot remains immutable, but computed remaining quantity is 0
        $lotFresh = $lot->fresh();
        $this->assertEquals(10.0, (float) $lotFresh->quantity);
        $this->assertEquals(1000.00, (float) $lotFresh->buy_price);
        $this->assertEquals(0.0, (float) $lotFresh->remaining_quantity);
        $this->assertTrue($lotFresh->is_fully_sold);
    }

    public function test_partial_lot_sale_leaves_original_lot_immutable_and_reduces_remaining_quantity(): void
    {
        $this->actingAs($this->user);

        $lot = Investment::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'name' => 'Beximco Pharma',
            'type' => 'stock',
            'symbol' => 'BXPH',
            'quantity' => 100,
            'buy_price' => 200.00,
            'current_price' => 250.00,
            'total_invested' => 20000.00,
            'current_value' => 25000.00,
            'currency' => 'BDT',
            'purchase_date' => '2026-01-01',
        ]);

        // Sell 40 units @ 300 = 12,000 proceeds.
        $this->post(route('investments.sales.store', $lot->id), [
            'quantity_sold' => 40,
            'sell_price' => 300.00,
            'credit_account_id' => $this->account->id,
            'sell_date' => '2026-03-01',
        ])->assertRedirect();

        $lotFresh = $lot->fresh();
        $this->assertEquals(100.0, (float) $lotFresh->quantity);
        $this->assertEquals(200.00, (float) $lotFresh->buy_price);
        $this->assertEquals(60.0, (float) $lotFresh->remaining_quantity);
        $this->assertFalse($lotFresh->is_fully_sold);
    }

    public function test_multiple_partial_sales_against_same_lot_correctly_track_cumulative_remaining_quantity(): void
    {
        $this->actingAs($this->user);

        $lot = Investment::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'name' => 'Grameenphone Lot',
            'type' => 'stock',
            'symbol' => 'GP',
            'quantity' => 50,
            'buy_price' => 300.00,
            'current_price' => 350.00,
            'total_invested' => 15000.00,
            'current_value' => 17500.00,
            'currency' => 'BDT',
            'purchase_date' => '2026-01-01',
        ]);

        // Sale 1: 15 units
        $this->post(route('investments.sales.store', $lot->id), [
            'quantity_sold' => 15,
            'sell_price' => 350.00,
            'credit_account_id' => $this->account->id,
            'sell_date' => '2026-02-01',
        ])->assertRedirect();

        $this->assertEquals(35.0, (float) $lot->fresh()->remaining_quantity);

        // Sale 2: 20 units
        $this->post(route('investments.sales.store', $lot->id), [
            'quantity_sold' => 20,
            'sell_price' => 360.00,
            'credit_account_id' => $this->account->id,
            'sell_date' => '2026-03-01',
        ])->assertRedirect();

        $this->assertEquals(15.0, (float) $lot->fresh()->remaining_quantity);
        $this->assertEquals(2, $lot->fresh()->sales()->count());
    }

    public function test_sale_rejected_when_quantity_sold_exceeds_remaining_lot_quantity(): void
    {
        $this->actingAs($this->user);

        $lot = Investment::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'name' => 'Limited Commodity',
            'type' => 'commodity',
            'quantity' => 10,
            'buy_price' => 500.00,
            'current_price' => 550.00,
            'total_invested' => 5000.00,
            'current_value' => 5500.00,
            'currency' => 'BDT',
            'purchase_date' => '2026-01-01',
        ]);

        // Attempting to sell 15 units when only 10 available
        $response = $this->post(route('investments.sales.store', $lot->id), [
            'quantity_sold' => 15,
            'sell_price' => 600.00,
            'credit_account_id' => $this->account->id,
            'sell_date' => '2026-02-01',
        ]);

        $response->assertSessionHasErrors('quantity_sold');
        $this->assertEquals(0, InvestmentSale::count());
    }

    public function test_user_cannot_sell_or_view_sales_for_another_users_lot(): void
    {
        $otherUser = User::factory()->create();
        $otherLot = Investment::create([
            'user_id' => $otherUser->id,
            'name' => 'Secret Holding',
            'type' => 'stock',
            'symbol' => 'SECRET',
            'quantity' => 10,
            'buy_price' => 100.00,
            'current_price' => 100.00,
            'total_invested' => 1000.00,
            'current_value' => 1000.00,
            'currency' => 'BDT',
        ]);

        $this->actingAs($this->user);

        // Attempting to post sale to another user's lot returns 404 Not Found (tenant-isolated)
        $response = $this->post(route('investments.sales.store', $otherLot->id), [
            'quantity_sold' => 5,
            'sell_price' => 150.00,
            'credit_account_id' => $this->account->id,
            'sell_date' => '2026-02-01',
        ]);

        $response->assertNotFound();
    }

    public function test_get_summary_correctly_separates_realized_and_unrealized_gain_loss(): void
    {
        $this->actingAs($this->user);

        // Lot 1: 10 units @ 1,000. Current price 1,200. (Unrealized gain: 2,000)
        $lot1 = Investment::create([
            'user_id' => $this->user->id,
            'name' => 'Open Stock',
            'type' => 'stock',
            'symbol' => 'OPEN',
            'quantity' => 10,
            'buy_price' => 1000.00,
            'current_price' => 1200.00,
            'total_invested' => 10000.00,
            'current_value' => 12000.00,
            'currency' => 'BDT',
        ]);

        // Lot 2: 10 units @ 500. Sold 10 units @ 800. (Realized gain: 3,000)
        $lot2 = Investment::create([
            'user_id' => $this->user->id,
            'name' => 'Closed Stock',
            'type' => 'stock',
            'symbol' => 'CLOSED',
            'quantity' => 10,
            'buy_price' => 500.00,
            'current_price' => 800.00,
            'total_invested' => 5000.00,
            'current_value' => 8000.00,
            'currency' => 'BDT',
        ]);

        $this->post(route('investments.sales.store', $lot2->id), [
            'quantity_sold' => 10,
            'sell_price' => 800.00,
            'credit_account_id' => $this->account->id,
            'sell_date' => '2026-02-01',
        ])->assertRedirect();

        /** @var InvestmentService $service */
        $service = app(InvestmentService::class);
        $summary = $service->getSummary();

        $this->assertEquals(10000.00, $summary['total_invested']);
        $this->assertEquals(12000.00, $summary['total_current_value']);
        $this->assertEquals(2000.00, $summary['unrealized_gain_loss']);
        $this->assertEquals(3000.00, $summary['realized_gain_loss']);
        $this->assertEquals(5000.00, $summary['total_gain_loss']);
    }

    public function test_undoing_sale_soft_deletes_record_without_reversing_account_credit(): void
    {
        $this->actingAs($this->user);

        $lot = Investment::create([
            'user_id' => $this->user->id,
            'name' => 'Undone Sale Stock',
            'type' => 'stock',
            'symbol' => 'UNDO',
            'quantity' => 20,
            'buy_price' => 100.00,
            'current_price' => 150.00,
            'total_invested' => 2000.00,
            'current_value' => 3000.00,
            'currency' => 'BDT',
        ]);

        $this->post(route('investments.sales.store', $lot->id), [
            'quantity_sold' => 10,
            'sell_price' => 150.00,
            'credit_account_id' => $this->account->id,
            'sell_date' => '2026-02-01',
        ])->assertRedirect();

        $this->assertEquals(51500.00, $this->account->fresh()->balance);
        $this->assertEquals(10.0, (float) $lot->fresh()->remaining_quantity);

        $sale = InvestmentSale::where('investment_id', $lot->id)->firstOrFail();

        // Undo sale (soft-delete)
        $this->delete(route('investment-sales.destroy', $sale->id))->assertRedirect();

        // 1. Sale is soft-deleted
        $this->assertSoftDeleted('investment_sales', ['id' => $sale->id]);

        // 2. Account credit remains untouched (no auto-reversal: 51,500)
        $this->assertEquals(51500.00, $this->account->fresh()->balance);

        // 3. Remaining quantity rises back to 20
        $this->assertEquals(20.0, (float) $lot->fresh()->remaining_quantity);
    }

    public function test_undone_sale_is_excluded_from_remaining_quantity_calculation(): void
    {
        $this->actingAs($this->user);

        $lot = Investment::create([
            'user_id' => $this->user->id,
            'name' => 'Test SoftDelete Exclusion',
            'type' => 'crypto',
            'symbol' => 'BTC',
            'quantity' => 5,
            'buy_price' => 1000.00,
            'current_price' => 1200.00,
            'total_invested' => 5000.00,
            'current_value' => 6000.00,
            'currency' => 'BDT',
        ]);

        $sale = InvestmentSale::create([
            'user_id' => $this->user->id,
            'investment_id' => $lot->id,
            'credit_account_id' => $this->account->id,
            'quantity_sold' => 2,
            'sell_price' => 1200.00,
            'gross_proceeds' => 2400.00,
            'cost_basis' => 2000.00,
            'realized_gain' => 400.00,
            'realized_gain_percentage' => 20.00,
            'sell_date' => '2026-02-01',
        ]);

        $this->assertEquals(3.0, (float) $lot->fresh()->remaining_quantity);

        // Soft-delete the sale
        $sale->delete();

        // Soft-deleted sale is excluded by global scope; remaining_quantity equals original 5
        $this->assertEquals(5.0, (float) $lot->fresh()->remaining_quantity);
    }

    public function test_fully_sold_lots_are_excluded_from_grouped_holding_aggregate(): void
    {
        $this->actingAs($this->user);

        // Lot 1: 10 units @ 100 (Open)
        Investment::create([
            'user_id' => $this->user->id,
            'name' => 'Tech Stock Lot 1',
            'type' => 'stock',
            'symbol' => 'TECH',
            'quantity' => 10,
            'buy_price' => 100.00,
            'current_price' => 150.00,
            'total_invested' => 1000.00,
            'current_value' => 1500.00,
            'currency' => 'BDT',
        ]);

        // Lot 2: 10 units @ 100 (Fully Sold)
        $lot2 = Investment::create([
            'user_id' => $this->user->id,
            'name' => 'Tech Stock Lot 2',
            'type' => 'stock',
            'symbol' => 'TECH',
            'quantity' => 10,
            'buy_price' => 100.00,
            'current_price' => 150.00,
            'total_invested' => 1000.00,
            'current_value' => 1500.00,
            'currency' => 'BDT',
        ]);

        InvestmentSale::create([
            'user_id' => $this->user->id,
            'investment_id' => $lot2->id,
            'credit_account_id' => $this->account->id,
            'quantity_sold' => 10,
            'sell_price' => 150.00,
            'gross_proceeds' => 1500.00,
            'cost_basis' => 1000.00,
            'realized_gain' => 500.00,
            'sell_date' => '2026-02-01',
        ]);

        /** @var InvestmentService $service */
        $service = app(InvestmentService::class);
        $grouped = $service->getHoldingsGroupedBySymbol();

        $techGroup = $grouped->firstWhere('symbol', 'TECH');

        $this->assertNotNull($techGroup);
        // Consolidated aggregate quantity includes ONLY open units (10, not 20)
        $this->assertEquals(10.0, (float) $techGroup['quantity']);
        $this->assertEquals(1, $techGroup['lot_count']);
    }

    public function test_deleting_and_restoring_investment_lot_cascades_to_sales_records(): void
    {
        $this->actingAs($this->user);

        $lot = Investment::create([
            'user_id' => $this->user->id,
            'name' => 'Cascade Test Stock',
            'type' => 'stock',
            'symbol' => 'CASC',
            'quantity' => 20,
            'buy_price' => 100.00,
            'current_price' => 120.00,
            'total_invested' => 2000.00,
            'current_value' => 2400.00,
            'currency' => 'BDT',
        ]);

        $sale = InvestmentSale::create([
            'user_id' => $this->user->id,
            'investment_id' => $lot->id,
            'credit_account_id' => $this->account->id,
            'quantity_sold' => 10,
            'sell_price' => 120.00,
            'gross_proceeds' => 1200.00,
            'cost_basis' => 1000.00,
            'realized_gain' => 200.00,
            'sell_date' => '2026-02-01',
        ]);

        /** @var InvestmentService $service */
        $service = app(InvestmentService::class);

        // 1. Soft-delete investment lot
        $service->delete($lot);

        $this->assertSoftDeleted('investments', ['id' => $lot->id]);
        $this->assertSoftDeleted('investment_sales', ['id' => $sale->id]);

        // Realized gain of trashed lot is excluded from active summary
        $summary = $service->getSummary();
        $this->assertEquals(0.0, (float) $summary['realized_gain_loss']);

        // 2. Restore investment lot
        $service->restore($lot);

        $this->assertDatabaseHas('investments', ['id' => $lot->id, 'deleted_at' => null]);
        $this->assertDatabaseHas('investment_sales', ['id' => $sale->id, 'deleted_at' => null]);

        $summaryRestored = $service->getSummary();
        $this->assertEquals(200.00, (float) $summaryRestored['realized_gain_loss']);
    }
}
