<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TransferWithFeeTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Account $fromAccount;

    private Account $toAccount;

    private TransactionService $txService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();

        $this->fromAccount = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Source Bank Account',
            'type' => 'bank',
            'balance' => 10000.00,
            'initial_balance' => 10000.00,
            'currency' => 'BDT',
        ]);

        $this->toAccount = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Destination Wallet',
            'type' => 'wallet',
            'balance' => 2000.00,
            'initial_balance' => 2000.00,
            'currency' => 'BDT',
        ]);

        $this->txService = app(TransactionService::class);
    }

    public function test_transfer_with_companion_fee_executes_atomically(): void
    {
        $payload = [
            'user_id' => $this->user->id,
            'type' => 'transfer',
            'account_id' => $this->fromAccount->id,
            'to_account_id' => $this->toAccount->id,
            'amount' => 5000.00,
            'fee_amount' => 50.00,
            'description' => 'Transfer to bKash',
            'transaction_date' => now()->toDateString(),
        ];

        $transfer = $this->txService->create($payload);

        $this->assertNotNull($transfer);
        $this->assertEquals(5000.00, (float) $transfer->amount);

        // Source account: 10,000 - 5,000 (transfer) - 50 (fee) = 4,950
        $this->fromAccount->refresh();
        $this->assertEquals(4950.00, (float) $this->fromAccount->balance);

        // Destination account: 2,000 + 5,000 (transfer) = 7,000
        $this->toAccount->refresh();
        $this->assertEquals(7000.00, (float) $this->toAccount->balance);

        // Verify companion fee transaction exists
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $this->fromAccount->id,
            'type' => 'debit',
            'amount' => 50.00,
        ]);
    }

    public function test_transfer_zero_fee_does_not_create_fee_transaction(): void
    {
        $payload = [
            'user_id' => $this->user->id,
            'type' => 'transfer',
            'account_id' => $this->fromAccount->id,
            'to_account_id' => $this->toAccount->id,
            'amount' => 1000.00,
            'fee_amount' => 0.00,
            'description' => 'Free Transfer',
            'transaction_date' => now()->toDateString(),
        ];

        $this->txService->create($payload);

        $this->fromAccount->refresh();
        $this->assertEquals(9000.00, (float) $this->fromAccount->balance);

        $this->toAccount->refresh();
        $this->assertEquals(3000.00, (float) $this->toAccount->balance);

        // Verify only 1 transaction recorded (the transfer)
        $this->assertDatabaseCount('transactions', 1);
    }
}
