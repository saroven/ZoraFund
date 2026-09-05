<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class QuickSearchTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    public function test_guest_cannot_access_quick_search(): void
    {
        $response = $this->getJson(route('quick-search', ['q' => 'loan']));
        $response->assertUnauthorized();
    }

    public function test_empty_query_returns_empty_results(): void
    {
        $response = $this->actingAs($this->user)->getJson(route('quick-search', ['q' => '']));
        $response->assertOk();
        $response->assertJson([
            'accounts' => [],
            'debts' => [],
            'goals' => [],
            'transactions' => [],
        ]);
    }

    public function test_user_can_quick_search_across_debts_accounts_and_transactions(): void
    {
        // 1. Debt
        $debt = Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Personal Loan City',
            'type' => 'personal_loan',
            'lender_name' => 'City Bank',
            'total_amount' => 50000,
            'current_balance' => 30000,
            'status' => 'active',
        ]);

        // 2. Account
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Loan Repayment Account',
            'type' => 'bank',
            'balance' => 15000,
        ]);

        // 3. Goal
        $goal = Goal::create([
            'user_id' => $this->user->id,
            'name' => 'Pay off loan early',
            'target_amount' => 30000,
            'current_amount' => 5000,
            'status' => 'active',
        ]);

        // 4. Transaction
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'debt_id' => $debt->id,
            'type' => 'expense',
            'amount' => 2000,
            'description' => 'Installment for Personal Loan',
            'transaction_date' => now()->toDateString(),
        ]);

        $response = $this->actingAs($this->user)->getJson(route('quick-search', ['q' => 'loan']));

        $response->assertOk();
        $response->assertJsonCount(1, 'debts');
        $response->assertJsonCount(1, 'accounts');
        $response->assertJsonCount(1, 'goals');
        $response->assertJsonCount(1, 'transactions');
        $response->assertJsonFragment(['name' => 'Personal Loan City']);
        $response->assertJsonFragment(['name' => 'Loan Repayment Account']);
        $response->assertJsonFragment(['name' => 'Pay off loan early']);
        $response->assertJsonFragment(['description' => 'Installment for Personal Loan']);
    }

    public function test_quick_search_isolates_tenants(): void
    {
        $otherUser = User::factory()->create();

        Debt::create([
            'user_id' => $otherUser->id,
            'name' => 'Secret Other Loan',
            'type' => 'personal_loan',
            'total_amount' => 10000,
            'current_balance' => 10000,
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->getJson(route('quick-search', ['q' => 'Secret']));

        $response->assertOk();
        $response->assertJsonCount(0, 'debts');
    }
}
