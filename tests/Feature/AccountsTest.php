<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AccountsTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    public function test_user_can_view_accounts_index(): void
    {
        Account::create([
            'user_id' => $this->user->id,
            'name' => 'Brac Bank',
            'type' => 'bank',
            'balance' => 50000,
            'initial_balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        Account::create([
            'user_id' => $this->user->id,
            'name' => 'bKash Personal',
            'type' => 'wallet',
            'balance' => 12000,
            'initial_balance' => 12000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        $response = $this->actingAs($this->user)->get(route('accounts.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Accounts/Index')
            ->has('accounts', 2)
            ->has('summary')
            ->has('netWorth')
        );
    }

    public function test_user_can_create_account(): void
    {
        $response = $this->actingAs($this->user)->post(route('accounts.store'), [
            'name' => 'City Bank Savings',
            'type' => 'bank',
            'provider' => 'City Bank',
            'initial_balance' => '25000',
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('accounts', [
            'user_id' => $this->user->id,
            'name' => 'City Bank Savings',
            'type' => 'bank',
            'balance' => 25000,
        ]);
    }

    public function test_user_can_update_account(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Old Account Name',
            'type' => 'cash',
            'balance' => 5000,
            'initial_balance' => 5000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        $response = $this->actingAs($this->user)->put(route('accounts.update', $account->id), [
            'name' => 'Emergency Cash Reserves',
            'type' => 'cash',
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
            'notes' => 'Kept in home safe',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'name' => 'Emergency Cash Reserves',
            'notes' => 'Kept in home safe',
        ]);
    }

    public function test_user_cannot_view_or_modify_other_users_account(): void
    {
        $otherUser = User::factory()->create();
        $otherAccount = Account::create([
            'user_id' => $otherUser->id,
            'name' => 'Secret Vault',
            'type' => 'bank',
            'balance' => 999999,
            'initial_balance' => 999999,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        $response = $this->actingAs($this->user)->get(route('accounts.show', $otherAccount->id));
        $response->assertStatus(404);

        $updateResponse = $this->actingAs($this->user)->put(route('accounts.update', $otherAccount->id), [
            'name' => 'Hacked Name',
            'type' => 'bank',
        ]);
        $updateResponse->assertStatus(404);
    }
}
