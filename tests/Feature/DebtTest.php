<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DebtTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    public function test_user_can_view_debts_index_page(): void
    {
        Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Visa Card',
            'type' => 'credit_card',
            'lender_name' => 'City Bank',
            'total_amount' => 100000,
            'current_balance' => 45000,
            'interest_rate' => 18.50,
            'minimum_payment' => 2500,
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->get(route('debts.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Debts/Index')
            ->has('debts', 1)
            ->has('summary')
        );
    }

    public function test_user_can_create_a_debt_record(): void
    {
        $payload = [
            'name' => 'Car Loan',
            'type' => 'car_loan',
            'lender_name' => 'Eastern Bank',
            'total_amount' => 800000,
            'current_balance' => 600000,
            'interest_rate' => 9.50,
            'minimum_payment' => 18000,
            'next_payment_date' => now()->addDays(10)->toDateString(),
        ];

        $response = $this->actingAs($this->user)->post(route('debts.store'), $payload);

        $response->assertRedirect();
        $this->assertDatabaseHas('debts', [
            'user_id' => $this->user->id,
            'name' => 'Car Loan',
            'type' => 'car_loan',
            'total_amount' => 800000,
            'current_balance' => 600000,
        ]);
    }

    public function test_user_can_make_a_payment_to_reduce_debt_balance(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Salary Account',
            'type' => 'bank',
            'balance' => 50000,
        ]);

        $debt = Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Personal Loan',
            'type' => 'personal_loan',
            'total_amount' => 50000,
            'current_balance' => 20000,
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('debts.payment', $debt->id), [
            'amount' => 5000,
            'account_id' => $account->id,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('debts', [
            'id' => $debt->id,
            'current_balance' => 15000,
            'status' => 'active',
        ]);
        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'balance' => 45000,
        ]);
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'debt_id' => $debt->id,
            'account_id' => $account->id,
            'amount' => 5000,
        ]);
    }

    public function test_debt_auto_marks_paid_off_when_balance_reaches_zero(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Checking Account',
            'type' => 'bank',
            'balance' => 10000,
        ]);

        $debt = Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Student Credit Card',
            'type' => 'credit_card',
            'total_amount' => 15000,
            'current_balance' => 3000,
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('debts.payment', $debt->id), [
            'amount' => 3500,
            'account_id' => $account->id,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('debts', [
            'id' => $debt->id,
            'current_balance' => 0,
            'status' => 'paid_off',
        ]);
        // Capped at remaining 3000
        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'balance' => 7000,
        ]);
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'debt_id' => $debt->id,
            'account_id' => $account->id,
            'amount' => 3000,
        ]);
    }

    public function test_user_can_delete_a_debt_record(): void
    {
        $debt = Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Old Loan',
            'type' => 'other',
            'total_amount' => 10000,
            'current_balance' => 5000,
        ]);

        $response = $this->actingAs($this->user)->delete(route('debts.destroy', $debt->id));

        $response->assertRedirect();
        $this->assertSoftDeleted('debts', [
            'id' => $debt->id,
        ]);
    }

    public function test_user_can_make_payment_and_deduct_from_account(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'City Bank',
            'type' => 'bank',
            'balance' => 50000,
        ]);

        $debt = Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Credit Card',
            'type' => 'credit_card',
            'total_amount' => 30000,
            'current_balance' => 20000,
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('debts.payment', $debt->id), [
            'amount' => 5000,
            'account_id' => $account->id,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('debts', [
            'id' => $debt->id,
            'current_balance' => 15000,
        ]);
        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'balance' => 45000,
        ]);
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'amount' => 5000,
            'description' => 'Debt Pay-Down: Credit Card',
        ]);
    }

    public function test_deleting_loan_reverses_account_credit(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'City Bank',
            'type' => 'bank',
            'balance' => 50000,
        ]);

        $payload = [
            'name' => 'Mistaken Loan',
            'type' => 'personal_loan',
            'total_amount' => 20000,
            'account_id' => $account->id,
        ];

        $this->actingAs($this->user)->post(route('debts.store'), $payload);

        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'balance' => 70000,
        ]);

        $debt = Debt::where('name', 'Mistaken Loan')->first();

        $this->actingAs($this->user)->delete(route('debts.destroy', $debt->id));

        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'balance' => 50000,
        ]);
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'amount' => 20000,
            'description' => 'Liability Deleted / Reversal: Mistaken Loan',
        ]);
    }

    public function test_deleting_half_paid_loan_only_reverses_remaining_balance(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'City Bank',
            'type' => 'bank',
            'balance' => 100000,
        ]);

        // Day 1: Create 100,000 loan -> Bank balance becomes 200,000
        $this->actingAs($this->user)->post(route('debts.store'), [
            'name' => 'Half Paid Loan',
            'type' => 'personal_loan',
            'total_amount' => 100000,
            'account_id' => $account->id,
        ]);

        $debt = Debt::where('name', 'Half Paid Loan')->first();

        // Pay down 60,000 from Bank -> Remaining current_balance = 40,000. Bank balance = 140,000
        $this->actingAs($this->user)->post(route('debts.payment', $debt->id), [
            'amount' => 60000,
            'account_id' => $account->id,
        ]);

        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'balance' => 140000,
        ]);

        // Delete loan mid-way -> Only remaining 40,000 should be reversed. Bank balance goes back to 100,000
        $this->actingAs($this->user)->delete(route('debts.destroy', $debt->id));

        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'balance' => 100000,
        ]);
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'amount' => 40000,
            'description' => 'Liability Deleted / Reversal: Half Paid Loan',
        ]);
    }

    public function test_updating_debt_parameters_does_not_modify_current_balance(): void
    {
        $debt = Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Fixed Mortgage',
            'type' => 'mortgage',
            'total_amount' => 5000000,
            'current_balance' => 4800000,
            'interest_rate' => 8.5,
            'status' => 'active',
        ]);

        // Direct balance writes are rejected: use Record Payment flow instead.
        $response = $this->actingAs($this->user)->put(route('debts.update', $debt->id), [
            'name' => 'Renamed Mortgage',
            'current_balance' => 100,
            'interest_rate' => 7.9,
        ]);

        $response->assertRedirect();
        $response->assertSessionHasErrors('current_balance');
        $this->assertDatabaseHas('debts', [
            'id' => $debt->id,
            'name' => 'Fixed Mortgage', // Untouched — request rejected
            'current_balance' => 4800000, // Untouched
        ]);

        // Clean edit without balance succeeds.
        $response = $this->actingAs($this->user)->put(route('debts.update', $debt->id), [
            'name' => 'Renamed Mortgage',
            'interest_rate' => 7.9,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('debts', [
            'id' => $debt->id,
            'name' => 'Renamed Mortgage',
            'current_balance' => 4800000, // Untouched
            'interest_rate' => 7.9,
        ]);
    }

    public function test_user_can_fetch_payoff_simulation(): void
    {
        Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Visa Card',
            'type' => 'credit_card',
            'total_amount' => 90000,
            'current_balance' => 80000,
            'interest_rate' => 24.0,
            'minimum_payment' => 2000,
            'status' => 'active',
        ]);
        Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Personal Loan',
            'type' => 'personal_loan',
            'total_amount' => 50000,
            'current_balance' => 40000,
            'interest_rate' => 12.0,
            'minimum_payment' => 3000,
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->getJson(route('debts.simulation', ['extra' => 5000]));

        $response->assertOk();
        $response->assertJsonStructure([
            'snowball' => ['strategy', 'feasible', 'months', 'debt_free_date', 'total_interest', 'payoff_order', 'series'],
            'avalanche' => ['strategy', 'feasible', 'months', 'debt_free_date', 'total_interest', 'payoff_order', 'series'],
        ]);
        $response->assertJsonPath('snowball.feasible', true);
        $response->assertJsonPath('avalanche.feasible', true);
        // Lowest balance first vs highest APR first.
        $this->assertSame('Personal Loan', $response->json('snowball.payoff_order.0.name'));
        $this->assertSame('Visa Card', $response->json('avalanche.payoff_order.0.name'));
    }

    public function test_payoff_simulation_requires_authentication(): void
    {
        $response = $this->getJson(route('debts.simulation'));

        $response->assertUnauthorized();
    }

    public function test_payoff_simulation_validates_extra(): void
    {
        $response = $this->actingAs($this->user)->getJson(route('debts.simulation', ['extra' => -100]));

        $response->assertUnprocessable();
        $response->assertJsonValidationErrors('extra');
    }
}
