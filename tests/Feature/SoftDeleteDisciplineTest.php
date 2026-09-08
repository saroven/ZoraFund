<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Services\AccountService;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SoftDeleteDisciplineTest extends TestCase
{
    use RefreshDatabase;

    private User $owner;

    private User $attacker;

    private AccountService $accountService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->owner = User::factory()->create();
        $this->attacker = User::factory()->create();
        $this->accountService = app(AccountService::class);
    }

    public function test_soft_deleted_account_preserves_linked_transactions(): void
    {
        $account = new Account(['name' => 'Main Checking', 'type' => 'bank', 'balance' => 5000]);
        $account->user_id = $this->owner->id;
        $account->save();

        $tx = new Transaction([
            'account_id' => $account->id,
            'type' => 'debit',
            'amount' => 150,
            'transaction_date' => now()->toDateString(),
            'description' => 'Groceries',
        ]);
        $tx->user_id = $this->owner->id;
        $tx->save();

        // Soft delete account
        $this->accountService->delete($account);

        $this->assertSoftDeleted('accounts', ['id' => $account->id]);
        $this->assertDatabaseHas('transactions', ['id' => $tx->id, 'account_id' => $account->id]);
    }

    public function test_soft_deleted_account_can_be_restored(): void
    {
        $account = new Account(['name' => 'Savings', 'type' => 'bank', 'balance' => 10000]);
        $account->user_id = $this->owner->id;
        $account->save();
        $account->delete();

        $this->assertSoftDeleted('accounts', ['id' => $account->id]);

        // Restore via AccountService / Route
        $response = $this->actingAs($this->owner)->post(route('accounts.restore', $account->id));
        $response->assertRedirect();

        $this->assertDatabaseHas('accounts', ['id' => $account->id, 'deleted_at' => null]);
    }

    public function test_attacker_cannot_restore_owners_soft_deleted_account(): void
    {
        $account = new Account(['name' => 'Vault', 'type' => 'bank', 'balance' => 50000]);
        $account->user_id = $this->owner->id;
        $account->save();
        $account->delete();

        $response = $this->actingAs($this->attacker)->post(route('accounts.restore', $account->id));
        $response->assertNotFound();

        $this->assertSoftDeleted('accounts', ['id' => $account->id]);
    }

    public function test_hard_purge_removes_account_and_cascades_linked_transactions(): void
    {
        $account = new Account(['name' => 'Old Wallet', 'type' => 'wallet', 'balance' => 0]);
        $account->user_id = $this->owner->id;
        $account->save();

        $tx = new Transaction([
            'account_id' => $account->id,
            'type' => 'debit',
            'amount' => 50,
            'transaction_date' => now()->toDateString(),
            'description' => 'Coffee',
        ]);
        $tx->user_id = $this->owner->id;
        $tx->save();

        // Hard purge account
        $this->accountService->purge($account);

        $this->assertDatabaseMissing('accounts', ['id' => $account->id]);
        $this->assertDatabaseMissing('transactions', ['id' => $tx->id]);
    }
}
