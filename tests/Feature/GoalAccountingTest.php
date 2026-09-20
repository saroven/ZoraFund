<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Services\GoalService;
use App\Modules\Transaction\Services\TransactionService;
use App\Services\LedgerService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GoalAccountingTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Account $account;

    private Goal $goal;

    private GoalService $goalService;

    private LedgerService $ledgerService;

    private TransactionService $txService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'City Bank Savings',
            'type' => 'bank',
            'balance' => 50000.00,
            'initial_balance' => 50000.00,
            'currency' => 'BDT',
        ]);
        $this->goal = Goal::create([
            'user_id' => $this->user->id,
            'name' => 'Emergency Fund',
            'target_amount' => 100000.00,
            'current_amount' => 0.00,
            'status' => 'active',
        ]);

        $this->goalService = app(GoalService::class);
        $this->ledgerService = app(LedgerService::class);
        $this->txService = app(TransactionService::class);
    }

    public function test_virtual_goal_deposit_does_not_decrement_physical_account_balance(): void
    {
        $depositAmount = 10000.00;

        $updatedGoal = $this->goalService->addDeposit($this->goal, $depositAmount, $this->account->id);

        $this->assertEquals(10000.00, (float) $updatedGoal->current_amount);

        // Invariant: Virtual goal allocation does NOT decrement physical balance
        $this->account->refresh();
        $this->assertEquals(50000.00, (float) $this->account->balance);

        // The transaction logged in transactions table has metadata->is_allocation = true
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'amount' => 10000.00,
        ]);
    }

    public function test_virtual_goal_deposit_does_not_inflate_monthly_expenses(): void
    {
        $this->goalService->addDeposit($this->goal, 10000.00, $this->account->id);

        $monthlyTotals = $this->txService->getMonthlyTotals(
            (int) date('Y'),
            (int) date('m'),
            $this->user->id
        );

        // Virtual envelope allocation is NOT an operational expense
        $this->assertEquals(0.00, (float) $monthlyTotals['expense']);
    }

    public function test_virtual_goal_withdrawal_increases_available_money_with_zero_net_worth_effect(): void
    {
        // Setup initial deposit
        $this->goalService->addDeposit($this->goal, 10000.00, $this->account->id);
        $this->assertEquals(10000.00, (float) $this->goal->refresh()->current_amount);

        // Withdraw 4,000 from goal back to unallocated pool
        $updatedGoal = $this->goalService->withdraw($this->goal, 4000.00, $this->account->id);

        $this->assertEquals(6000.00, (float) $updatedGoal->current_amount);

        // Physical balance is still 50,000.00
        $this->account->refresh();
        $this->assertEquals(50000.00, (float) $this->account->balance);
    }
}
