<?php

namespace Tests\Unit;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use App\Modules\Transaction\Models\Transaction;
use App\Services\LedgerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LedgerServiceTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private LedgerService $ledgerService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->ledgerService = new LedgerService;
    }

    private function createAccount(float $balance = 1000.0): Account
    {
        $account = new Account(['name' => 'Primary Bank', 'type' => 'bank', 'balance' => $balance]);
        $account->user_id = $this->user->id;
        $account->save();

        return $account->refresh();
    }

    public function test_apply_and_reverse_credit_transaction(): void
    {
        $account = $this->createAccount(500.0);

        $tx = new Transaction([
            'account_id' => $account->id,
            'type' => 'credit',
            'amount' => 200.0,
            'transaction_date' => now()->toDateString(),
        ]);
        $tx->user_id = $this->user->id;

        $this->ledgerService->applyTransaction($tx);
        $this->assertEquals(700.0, $account->fresh()->balance);

        $this->ledgerService->reverseTransaction($tx);
        $this->assertEquals(500.0, $account->fresh()->balance);
    }

    public function test_apply_and_reverse_transfer_transaction(): void
    {
        $source = $this->createAccount(1000.0);
        $destination = $this->createAccount(200.0);

        $tx = new Transaction([
            'account_id' => $source->id,
            'to_account_id' => $destination->id,
            'type' => 'transfer',
            'amount' => 300.0,
            'transaction_date' => now()->toDateString(),
        ]);
        $tx->user_id = $this->user->id;

        $this->ledgerService->applyTransaction($tx);
        $this->assertEquals(700.0, $source->fresh()->balance);
        $this->assertEquals(500.0, $destination->fresh()->balance);

        $this->ledgerService->reverseTransaction($tx);
        $this->assertEquals(1000.0, $source->fresh()->balance);
        $this->assertEquals(200.0, $destination->fresh()->balance);
    }

    public function test_record_debt_issuance_payment_and_reversal(): void
    {
        $account = $this->createAccount(1000.0);
        $debt = new Debt(['name' => 'Personal Loan', 'type' => 'personal_loan', 'total_amount' => 5000.0, 'current_balance' => 5000.0]);
        $debt->user_id = $this->user->id;
        $debt->save();

        // 1. Loan issuance credits account
        $issuanceTx = $this->ledgerService->recordDebtIssuance($account, $debt, 5000.0);
        $this->assertEquals(6000.0, $account->fresh()->balance);
        $this->assertEquals('credit', $issuanceTx->type);
        $this->assertEquals(5000.0, $issuanceTx->amount);

        // 2. Debt payment debits account
        $paymentTx = $this->ledgerService->recordDebtPayment($account, $debt, 1000.0);
        $this->assertEquals(5000.0, $account->fresh()->balance);
        $this->assertEquals('debit', $paymentTx->type);
        $this->assertEquals(1000.0, $paymentTx->amount);

        // 3. Debt write-off reversal debits remaining balance from account
        $reversalTx = $this->ledgerService->recordDebtReversal($account, $debt, 4000.0);
        $this->assertEquals(1000.0, $account->fresh()->balance);
        $this->assertEquals('debit', $reversalTx->type);
        $this->assertEquals(4000.0, $reversalTx->amount);
    }

    public function test_record_goal_deposit(): void
    {
        $account = $this->createAccount(2000.0);
        $goal = new Goal(['name' => 'Vacation', 'target_amount' => 5000.0, 'current_amount' => 0.0, 'status' => 'active']);
        $goal->user_id = $this->user->id;
        $goal->save();

        $depositTx = $this->ledgerService->recordGoalDeposit($account, $goal, 500.0);
        // Virtual envelope allocation: physical balance is untouched.
        $this->assertEquals(2000.0, (float) $account->fresh()->balance);
        $this->assertEquals('debit', $depositTx->type);
        $this->assertEquals(500.0, (float) $depositTx->amount);
        $this->assertEquals($goal->id, $depositTx->metadata['goal_id']);
        $this->assertTrue((bool) ($depositTx->metadata['is_allocation'] ?? false));
    }
}
