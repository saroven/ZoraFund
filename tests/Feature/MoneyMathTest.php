<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Services\AccountService;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MoneyMathTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    private function makeAccount(string $name, float $balance): Account
    {
        $account = new Account([
            'name' => $name,
            'type' => 'bank',
            'initial_balance' => $balance,
            'balance' => $balance,
        ]);
        $account->user_id = $this->user->id;
        $account->save();

        return $account->refresh();
    }

    public function test_transfer_moves_both_sides(): void
    {
        $from = $this->makeAccount('Source', 50000);
        $to = $this->makeAccount('Destination', 20000);

        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $from->id,
            'to_account_id' => $to->id,
            'type' => 'transfer',
            'amount' => 10000,
            'transaction_date' => now()->toDateString(),
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('accounts', ['id' => $from->id, 'balance' => 40000]);
        $this->assertDatabaseHas('accounts', ['id' => $to->id, 'balance' => 30000]);
    }

    public function test_recalculate_is_transfer_aware(): void
    {
        $from = $this->makeAccount('Source', 10000);
        $to = $this->makeAccount('Destination', 0);

        $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $from->id,
            'type' => 'credit',
            'amount' => 5000,
            'transaction_date' => now()->toDateString(),
        ]);
        $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $from->id,
            'to_account_id' => $to->id,
            'type' => 'transfer',
            'amount' => 2000,
            'transaction_date' => now()->toDateString(),
        ]);
        $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $to->id,
            'to_account_id' => $from->id,
            'type' => 'transfer',
            'amount' => 3000,
            'transaction_date' => now()->toDateString(),
        ]);

        // Corrupt then rebuild: 10000 + 5000 + 3000 - 2000 = 16000.
        $from->update(['balance' => 0]);
        app(AccountService::class)->recalculateBalance($from->fresh());

        $this->assertDatabaseHas('accounts', ['id' => $from->id, 'balance' => 16000]);
    }

    public function test_debt_overpayment_deducts_only_what_is_owed(): void
    {
        $account = $this->makeAccount('City Bank', 50000);

        $debt = new Debt([
            'name' => 'Card',
            'type' => 'credit_card',
            'total_amount' => 5000,
            'current_balance' => 200,
            'status' => 'active',
        ]);
        $debt->user_id = $this->user->id;
        $debt->save();

        $response = $this->actingAs($this->user)->post(route('debts.payment', $debt->id), [
            'amount' => 1000,
            'account_id' => $account->id,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('debts', ['id' => $debt->id, 'current_balance' => 0, 'status' => 'paid_off']);
        $this->assertDatabaseHas('accounts', ['id' => $account->id, 'balance' => 49800]);
        $this->assertDatabaseHas('transactions', ['debt_id' => $debt->id, 'amount' => 200]);
    }

    public function test_goal_deposit_rejected_when_not_active(): void
    {
        $goal = new Goal([
            'name' => 'Paused Goal',
            'target_amount' => 50000,
            'current_amount' => 10000,
            'status' => 'paused',
        ]);
        $goal->user_id = $this->user->id;
        $goal->save();

        $account = $this->makeAccount('Bank', 50000);

        $response = $this->actingAs($this->user)->post(route('goals.deposit', $goal->id), [
            'amount' => 1000,
            'account_id' => $account->id,
        ]);

        $response->assertStatus(422);
        $this->assertDatabaseHas('goals', ['id' => $goal->id, 'current_amount' => 10000]);
    }

    public function test_budget_invalid_month_falls_back_instead_of_500(): void
    {
        $response = $this->actingAs($this->user)->get(route('budgets.index', ['month' => 'evil']));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Budgets/Index')
            ->where('overview.month', now()->format('Y-m'))
        );
    }

    public function test_account_update_preserves_baseline(): void
    {
        $account = $this->makeAccount('Bank', 50000);

        $response = $this->actingAs($this->user)->put(route('accounts.update', $account->id), [
            'name' => 'Renamed Bank',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('accounts', [
            'id' => $account->id,
            'name' => 'Renamed Bank',
            'initial_balance' => 50000,
        ]);
    }
}
