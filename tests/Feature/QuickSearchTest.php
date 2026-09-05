<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Budget\Models\Budget;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Transaction\Models\Category;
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
            'recurring' => [],
            'budgets' => [],
        ]);
    }

    public function test_user_can_quick_search_across_all_entities(): void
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

        // 4. Category
        $category = new Category([
            'name' => 'Loan Services',
            'type' => 'expense',
            'color' => '#f59e0b',
        ]);
        $category->user_id = $this->user->id;
        $category->save();

        // 5. Transaction
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'category_id' => $category->id,
            'debt_id' => $debt->id,
            'type' => 'debit',
            'amount' => 2000,
            'description' => 'Installment for Personal Loan',
            'transaction_date' => now()->toDateString(),
        ]);

        // 6. Recurring Transaction
        $recurring = new RecurringTransaction([
            'type' => 'expense',
            'account_id' => $account->id,
            'category_id' => $category->id,
            'name' => 'Monthly Loan Auto-Debit',
            'description' => 'Automated payment for loan',
            'amount' => 2000,
            'frequency' => 'monthly',
            'billing_day' => 5,
            'next_due_date' => now()->addDays(5)->toDateString(),
            'status' => 'active',
        ]);
        $recurring->user_id = $this->user->id;
        $recurring->save();

        // 7. Budget
        $budget = new Budget([
            'category_id' => $category->id,
            'amount' => 5000,
            'month' => now()->format('Y-m'),
            'notes' => 'Monthly loan allocation',
        ]);
        $budget->user_id = $this->user->id;
        $budget->save();

        $response = $this->actingAs($this->user)->getJson(route('quick-search', ['q' => 'loan']));

        $response->assertOk();
        $response->assertJsonCount(1, 'debts');
        $response->assertJsonCount(1, 'accounts');
        $response->assertJsonCount(1, 'goals');
        $response->assertJsonCount(1, 'transactions');
        $response->assertJsonCount(1, 'recurring');
        $response->assertJsonCount(1, 'budgets');

        $response->assertJsonFragment(['name' => 'Personal Loan City']);
        $response->assertJsonFragment(['name' => 'Loan Repayment Account']);
        $response->assertJsonFragment(['name' => 'Pay off loan early']);
        $response->assertJsonFragment(['description' => 'Installment for Personal Loan']);
        $response->assertJsonFragment(['name' => 'Monthly Loan Auto-Debit']);
        $response->assertJsonFragment(['notes' => 'Monthly loan allocation']);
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

        $otherAccount = Account::create([
            'user_id' => $otherUser->id,
            'name' => 'Secret Other Account',
            'type' => 'bank',
            'balance' => 1000,
        ]);

        $recurring = new RecurringTransaction([
            'type' => 'expense',
            'account_id' => $otherAccount->id,
            'name' => 'Secret Other Recurring',
            'amount' => 500,
            'frequency' => 'monthly',
            'billing_day' => 1,
            'next_due_date' => now()->addDays(5)->toDateString(),
            'status' => 'active',
        ]);
        $recurring->user_id = $otherUser->id;
        $recurring->save();

        $otherCategory = new Category([
            'name' => 'Secret Category',
            'type' => 'expense',
            'color' => '#10b981',
        ]);
        $otherCategory->user_id = $otherUser->id;
        $otherCategory->save();

        $budget = new Budget([
            'category_id' => $otherCategory->id,
            'amount' => 200,
            'month' => now()->format('Y-m'),
            'notes' => 'Secret Other Budget',
        ]);
        $budget->user_id = $otherUser->id;
        $budget->save();

        $response = $this->actingAs($this->user)->getJson(route('quick-search', ['q' => 'Secret']));

        $response->assertOk();
        $response->assertJsonCount(0, 'debts');
        $response->assertJsonCount(0, 'accounts');
        $response->assertJsonCount(0, 'goals');
        $response->assertJsonCount(0, 'transactions');
        $response->assertJsonCount(0, 'recurring');
        $response->assertJsonCount(0, 'budgets');
    }

    public function test_user_can_search_by_formatted_amount(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Salary Checking',
            'type' => 'bank',
            'balance' => 25000,
        ]);

        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'type' => 'credit',
            'amount' => 25000,
            'description' => 'Monthly Salary',
            'transaction_date' => now()->toDateString(),
        ]);

        // Search with commas and currency symbol: "25,000" and "BDT 25,000"
        $responseWithComma = $this->actingAs($this->user)->getJson(route('quick-search', ['q' => '25,000']));
        $responseWithComma->assertOk();
        $responseWithComma->assertJsonCount(1, 'accounts');
        $responseWithComma->assertJsonCount(1, 'transactions');

        $responseWithCurrency = $this->actingAs($this->user)->getJson(route('quick-search', ['q' => 'BDT 25,000']));
        $responseWithCurrency->assertOk();
        $responseWithCurrency->assertJsonCount(1, 'accounts');
        $responseWithCurrency->assertJsonCount(1, 'transactions');
    }
}
