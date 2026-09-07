<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\BrokerageAccount;
use App\Modules\Investment\Models\Instrument;
use App\Modules\Investment\Services\OrderService;
use App\Services\LedgerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InvestmentModuleTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private Account $liquid;
    private BrokerageAccount $broker;
    private Instrument $inst;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutVite();
        $this->user = User::factory()->create(['plan' => 'pro']);
        $this->actingAs($this->user);

        $this->liquid = new Account([
            'name' => 'DBBL', 'type' => 'bank', 'balance' => 100000,
            'initial_balance' => 100000, 'currency' => 'BDT',
            'is_active' => true, 'include_in_net_worth' => true,
        ]);
        $this->liquid->user_id = $this->user->id;
        $this->liquid->save();

        $this->broker = new BrokerageAccount([
            'label' => 'IDLC', 'broker_name' => 'IDLC', 'client_code' => 'C-001',
            'bo_id' => '1201230012345678', 'type' => 'cash', 'fee_rate' => 0.004, 'is_active' => true,
        ]);
        $this->broker->user_id = $this->user->id;
        $this->broker->save();

        $this->inst = new Instrument(['symbol' => 'GP', 'exchange' => 'DSE', 'category' => 'A', 'name' => 'Grameenphone']);
        $this->inst->user_id = $this->user->id;
        $this->inst->save();
    }

    public function test_buy_debits_fees_and_creates_lot(): void
    {
        $svc = app(OrderService::class);
        $ex = $svc->buy($this->user->id, [
            'brokerage_account_id' => $this->broker->id, 'account_id' => $this->liquid->id,
            'symbol' => 'GP', 'exchange' => 'DSE', 'qty' => 100, 'price' => 50,
            'executed_at' => now()->toDateString(),
        ]);

        // 5000 + 20 + 2.5 + 1.25 = 5023.75
        $this->assertEquals(5023.75, (float) $ex->net_amount);
        $this->assertEquals(94976.25, (float) $this->liquid->fresh()->balance);
    }

    public function test_sell_fifo_and_idempotent_reference(): void
    {
        $svc = app(OrderService::class);
        $buy = ['brokerage_account_id' => $this->broker->id, 'account_id' => $this->liquid->id,
            'symbol' => 'GP', 'exchange' => 'DSE', 'qty' => 100, 'price' => 50, 'executed_at' => now()->toDateString()];
        $svc->buy($this->user->id, $buy);

        $sell = array_merge($buy, ['qty' => 40, 'price' => 60, 'side' => 'SELL']);
        $e1 = $svc->sell($this->user->id, $sell);
        $e2 = $svc->sell($this->user->id, array_merge($sell, ['reference' => $e1->reference]));
        $this->assertEquals($e1->id, $e2->id);
    }

    public function test_oversell_rejected(): void
    {
        $this->expectException(\App\Exceptions\InsufficientLotQuantityException::class);
        app(OrderService::class)->sell($this->user->id, [
            'brokerage_account_id' => $this->broker->id, 'account_id' => $this->liquid->id,
            'symbol' => 'GP', 'exchange' => 'DSE', 'qty' => 10, 'price' => 50, 'executed_at' => now()->toDateString(),
        ]);
    }

    public function test_sell_credits_net_and_allocates_fifo(): void
    {
        $svc = app(OrderService::class);
        $buy = ['brokerage_account_id' => $this->broker->id, 'account_id' => $this->liquid->id,
            'symbol' => 'GP', 'exchange' => 'DSE', 'qty' => 100, 'price' => 50, 'executed_at' => now()->toDateString()];
        $svc->buy($this->user->id, $buy);
        $before = (float) $this->liquid->fresh()->balance;

        $ex = $svc->sell($this->user->id, array_merge($buy, ['qty' => 40, 'price' => 60]));
        // 2400 - 9.6 - 1.2 - 0.6 = 2388.6
        $this->assertEquals(2388.60, (float) $ex->net_amount);
        $this->assertEquals(round($before + 2388.60, 2), round((float) $this->liquid->fresh()->balance, 2));
        $this->assertEquals(40.0, (float) \App\Modules\Investment\Models\ExecutionAllocation::where('user_id', $this->user->id)->sum('qty'));
    }

    public function test_cash_dividend_credits_liquid(): void
    {
        $svc = app(OrderService::class);
        $svc->buy($this->user->id, ['brokerage_account_id' => $this->broker->id, 'account_id' => $this->liquid->id,
            'symbol' => 'GP', 'exchange' => 'DSE', 'qty' => 100, 'price' => 50, 'executed_at' => now()->toDateString()]);
        $before = (float) $this->liquid->fresh()->balance;

        $a = new \App\Modules\Investment\Models\CorporateAction([
            'instrument_id' => $this->inst->id, 'type' => 'cash_dividend',
            'cash_per_share' => 5, 'record_date' => now()->toDateString(), 'status' => 'declared',
        ]);
        $a->user_id = $this->user->id;
        $a->save();

        (new \App\Modules\Investment\Services\PayoutService())->applyCash($this->user->id, $a->id, $this->liquid->id);
        $this->assertEquals(round($before + 500, 2), round((float) $this->liquid->fresh()->balance, 2));
    }

    public function test_fdr_open_and_mature_with_accrual(): void
    {
        $svc = new \App\Modules\Investment\Services\FixedIncomeService();
        $f = $svc->open($this->user->id, ['account_id' => $this->liquid->id, 'bank' => 'DBBL',
            'kind' => 'FDR', 'principal' => 10000, 'rate' => 9,
            'start_date' => now()->subYear()->toDateString(), 'maturity_date' => now()->toDateString(), 'status' => 'open']);
        $this->assertEquals(90000.0, (float) $this->liquid->fresh()->balance);

        $svc->mature($this->user->id, $f->id, $this->liquid->id);
        // ~900 accrued over full year (365/366-day rounding)
        $this->assertGreaterThan(90000.0, (float) $this->liquid->fresh()->balance);
    }

    public function test_duplicate_reference_is_idempotent(): void
    {
        $svc = app(OrderService::class);
        $p = ['brokerage_account_id' => $this->broker->id, 'account_id' => $this->liquid->id,
            'symbol' => 'GP', 'exchange' => 'DSE', 'qty' => 10, 'price' => 50,
            'executed_at' => now()->toDateString(), 'reference' => 'TR-TEST-DUP-1'];
        $a = $svc->buy($this->user->id, $p);
        $b = $svc->buy($this->user->id, $p);
        $this->assertEquals($a->id, $b->id);
        $this->assertEquals(1, \App\Modules\Investment\Models\TradeExecution::where('user_id', $this->user->id)->where('reference', 'TR-TEST-DUP-1')->count());
    }

    public function test_trades_page_renders_trades_component(): void
    {
        $response = $this->get(route('investments.trades'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Investments/Trades')
            ->has('accounts')
            ->has('liquidAccounts')
            ->has('trades')
            ->has('marketConfig')
        );
    }

    public function test_import_page_renders_import_component(): void
    {
        $response = $this->get(route('investments.import'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Investments/Import')
            ->has('accounts')
            ->has('liquidAccounts')
        );
    }

    public function test_settings_page_renders_settings_component(): void
    {
        $response = $this->get(route('investments.settings'));

        $response->assertOk();
        $response->assertInertia(fn ($page) => $page
            ->component('Investments/Settings')
            ->has('marketConfig')
        );
    }

    public function test_export_route_uses_slash_url_and_downloads_csv(): void
    {
        $this->assertEquals('/investments/export', route('investments.export', [], false));

        $response = $this->get(route('investments.export'));

        $response->assertOk();
        $response->assertHeader('content-disposition', 'attachment; filename=investment-tax-report.csv');
    }

    public function test_tax_statement_route_renders_html_with_print_trigger(): void
    {
        $response = $this->get(route('investments.tax-statement'));

        $response->assertOk();
        $response->assertSee('Capital Gains');
        $response->assertSee('Tax Return Statement');
        $response->assertSee('window.print()');
        $response->assertSee('5,000,000.00 BDT');
    }

    public function test_void_trade_route_executes_successfully(): void
    {
        $svc = app(OrderService::class);
        $trade = $svc->buy($this->user->id, [
            'brokerage_account_id' => $this->broker->id,
            'account_id' => $this->liquid->id,
            'symbol' => 'GP',
            'exchange' => 'DSE',
            'qty' => 10,
            'price' => 50,
            'executed_at' => now()->toDateString(),
        ]);

        $response = $this->post(route('investments.trades.void', $trade->id));

        $response->assertRedirect();
        $response->assertSessionHas('success');
    }

    public function test_trade_store_validation_errors_for_empty_fields(): void
    {
        $response = $this->post(route('investments.trades.store'), []);

        $response->assertSessionHasErrors([
            'account_id',
            'symbol',
            'exchange',
            'side',
            'qty',
            'price',
            'executed_at',
        ]);
    }

    public function test_trade_store_validation_errors_for_invalid_values(): void
    {
        $response = $this->post(route('investments.trades.store'), [
            'account_id' => $this->liquid->id,
            'symbol' => 'GP',
            'exchange' => 'INVALID_EXCHANGE',
            'side' => 'HOLD',
            'qty' => 0,
            'price' => -10,
            'executed_at' => now()->addDay()->toDateString(),
        ]);

        $response->assertSessionHasErrors([
            'exchange',
            'side',
            'qty',
            'price',
            'executed_at',
        ]);
    }

    public function test_trade_store_validation_error_when_no_brokerage_account(): void
    {
        // Delete user's brokerage account
        $this->broker->delete();

        $response = $this->post(route('investments.trades.store'), [
            'account_id' => $this->liquid->id,
            'symbol' => 'GP',
            'exchange' => 'DSE',
            'side' => 'BUY',
            'qty' => 10,
            'price' => 50,
            'executed_at' => now()->toDateString(),
        ]);

        $response->assertSessionHasErrors('brokerage_account_id');
    }

    public function test_free_user_shows_upgrade_prompt_on_investment_routes(): void
    {
        $freeUser = User::factory()->create(['plan' => 'free']);
        $this->actingAs($freeUser);

        $response = $this->get(route('investments.trades'));
        $response->assertOk();
        $response->assertInertia(fn ($page) => $page->component('Investments/UpgradePrompt'));
    }
}
