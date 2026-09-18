<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Models\AccountReconciliation;
use App\Modules\Account\Services\AccountService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AccountReconciliationTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private Account $account;
    private AccountService $accountService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();

        $this->account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'HSBC Checking',
            'type' => 'bank',
            'balance' => 25000.00,
            'initial_balance' => 25000.00,
            'currency' => 'BDT',
        ]);

        $this->accountService = app(AccountService::class);
    }

    public function test_zero_delta_reconciliation_records_audit_without_adjustment_transaction(): void
    {
        $reconciliation = $this->accountService->reconcile($this->account, [
            'actual_balance' => 25000.00,
            'reason' => 'Monthly bank statement matched exactly',
            'reconciliation_date' => now()->toDateString(),
        ]);

        $this->assertNotNull($reconciliation);
        $this->assertEquals(0.00, (float) $reconciliation->delta);
        $this->assertNull($reconciliation->transaction_id);

        // Physical balance is unchanged
        $this->account->refresh();
        $this->assertEquals(25000.00, (float) $this->account->balance);

        // No adjustment transaction created
        $this->assertDatabaseCount('transactions', 0);

        // Reconciliation audit record exists
        $this->assertDatabaseHas('account_reconciliations', [
            'account_id' => $this->account->id,
            'previous_balance' => 25000.00,
            'actual_balance' => 25000.00,
            'delta' => 0.00,
        ]);
    }

    public function test_positive_delta_reconciliation_creates_credit_adjustment_and_updates_balance(): void
    {
        // Statement has 26,500.00 (+1,500 surplus)
        $reconciliation = $this->accountService->reconcile($this->account, [
            'actual_balance' => 26500.00,
            'reason' => 'Unrecorded bank interest income',
            'reconciliation_date' => now()->toDateString(),
        ]);

        $this->assertEquals(1500.00, (float) $reconciliation->delta);
        $this->assertNotNull($reconciliation->transaction_id);

        $this->account->refresh();
        $this->assertEquals(26500.00, (float) $this->account->balance);

        $this->assertDatabaseHas('transactions', [
            'id' => $reconciliation->transaction_id,
            'account_id' => $this->account->id,
            'type' => 'credit',
            'amount' => 1500.00,
        ]);
    }

    public function test_negative_delta_reconciliation_creates_debit_adjustment_and_updates_balance(): void
    {
        // Statement has 23,800.00 (-1,200 deficit)
        $reconciliation = $this->accountService->reconcile($this->account, [
            'actual_balance' => 23800.00,
            'reason' => 'Unrecorded bank service fee',
            'reconciliation_date' => now()->toDateString(),
        ]);

        $this->assertEquals(-1200.00, (float) $reconciliation->delta);
        $this->assertNotNull($reconciliation->transaction_id);

        $this->account->refresh();
        $this->assertEquals(23800.00, (float) $this->account->balance);

        $this->assertDatabaseHas('transactions', [
            'id' => $reconciliation->transaction_id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 1200.00,
        ]);
    }

    public function test_api_reconcile_endpoint(): void
    {
        Sanctum::actingAs($this->user);

        $response = $this->postJson("/api/v1/accounts/{$this->account->id}/reconcile", [
            'actual_balance' => 30000.00,
            'reason' => 'API reconciliation audit',
            'reconciliation_date' => now()->toDateString(),
        ]);

        $response->assertStatus(200);
        $response->assertJsonPath('success', true);

        $this->account->refresh();
        $this->assertEquals(30000.00, (float) $this->account->balance);
    }
}

