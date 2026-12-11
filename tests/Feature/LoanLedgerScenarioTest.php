<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Services\AccountService;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Lending\Models\Lending;
use App\Modules\Lending\Services\LendingService;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class LoanLedgerScenarioTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Account $account;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->actingAs($this->user);
        $this->account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Main',
            'type' => 'bank',
            'balance' => 10000,
            'initial_balance' => 10000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);
        $this->account->forceFill(['user_id' => $this->user->id])->save();
    }

    private function expect422(callable $fn): void
    {
        try {
            $fn();
            $this->fail('Expected HttpException 422.');
        } catch (HttpException $e) {
            $this->assertSame(422, $e->getStatusCode());
        }
    }

    private function assertRecalcAgrees(Account $account): void
    {
        $before = (float) $account->fresh()->balance;
        $recalculated = app(AccountService::class)->recalculateBalance($account->fresh());
        $this->assertEquals($before, (float) $recalculated->balance);
    }

    public function test_debt_full_lifecycle_ledger_agrees_at_every_step(): void
    {
        $debts = app(DebtService::class);
        $debt = $debts->create([
            'name' => 'Full Loan', 'type' => 'personal_loan',
            'total_amount' => 20000, 'current_balance' => 20000, 'status' => 'active',
        ], $this->account->id);
        $this->assertEquals(30000.0, (float) $this->account->fresh()->balance);
        $this->assertRecalcAgrees($this->account);

        $debts->recordPayment($debt, 5000, $this->account->id);
        $this->assertEquals(15000.0, (float) $debt->fresh()->current_balance);
        $this->assertEquals(25000.0, (float) $this->account->fresh()->balance);
        $this->assertRecalcAgrees($this->account);

        // Overpay: only the applied 15000 leaves the account.
        $debts->recordPayment($debt->fresh(), 99999, $this->account->id);
        $this->assertEquals(0.0, (float) $debt->fresh()->current_balance);
        $this->assertSame('paid_off', $debt->fresh()->status);
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);
        $this->assertRecalcAgrees($this->account);

        $credits = (float) Transaction::where('debt_id', $debt->id)->where('type', 'credit')->sum('amount');
        $debits = (float) Transaction::where('debt_id', $debt->id)->where('type', 'debit')->sum('amount');
        $this->assertEquals(20000.0, $credits);
        $this->assertEquals(20000.0, $debits);
        $this->assertEquals(10000.0, app(AccountService::class)->getNetWorthFor($this->user->id));
    }

    public function test_debt_cash_payment_blocks_delete_until_settled(): void
    {
        $debts = app(DebtService::class);
        $debt = $debts->create([
            'name' => 'Cash Loan', 'type' => 'personal_loan',
            'total_amount' => 20000, 'current_balance' => 20000, 'status' => 'active',
        ], $this->account->id);

        // Cash payment: balance drops, no ledger transaction, bank untouched.
        $debts->recordPayment($debt, 8000, null);
        $this->assertEquals(12000.0, (float) $debt->fresh()->current_balance);
        $this->assertEquals(30000.0, (float) $this->account->fresh()->balance);

        // Deleting now would reverse only 12000 of the 20000 credited.
        $this->expect422(fn () => $debts->delete($debt->fresh()));
        $this->assertDatabaseHas('debts', ['id' => $debt->id]);

        $debts->recordPayment($debt->fresh(), 12000, null);
        $this->assertTrue($debts->delete($debt->fresh()));
        $this->assertEquals(30000.0, (float) $this->account->fresh()->balance);
        $this->assertRecalcAgrees($this->account);
    }

    public function test_lending_full_lifecycle_ledger_agrees_at_every_step(): void
    {
        $lendings = app(LendingService::class);
        $lending = $lendings->create([
            'borrower_name' => 'Full Borrower',
            'principal_amount' => 10000, 'outstanding_balance' => 10000,
        ], $this->account->id);
        $this->assertEquals(0.0, (float) $this->account->fresh()->balance);
        $this->assertRecalcAgrees($this->account);

        $lendings->topUp($lending, 5000, $this->account->id);
        $this->assertEquals(15000.0, (float) $lending->fresh()->principal_amount);
        $this->assertEquals(-5000.0, (float) $this->account->fresh()->balance);

        $lendings->recordRepayment($lending->fresh(), 6000, $this->account->id);
        $this->assertEquals(9000.0, (float) $lending->fresh()->outstanding_balance);
        $this->assertEquals(1000.0, (float) $this->account->fresh()->balance);
        $this->assertRecalcAgrees($this->account);

        $lendings->recordRepayment($lending->fresh(), 99999, $this->account->id);
        $this->assertEquals(0.0, (float) $lending->fresh()->outstanding_balance);
        $this->assertSame('settled', $lending->fresh()->status);
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);
        $this->assertRecalcAgrees($this->account);

        $disbursed = (float) Transaction::where('lending_id', $lending->id)
            ->whereIn('metadata->lending_action', ['disbursement', 'top_up'])->sum('amount');
        $repaid = (float) Transaction::where('lending_id', $lending->id)
            ->where('metadata->lending_action', 'repayment')->sum('amount');
        $this->assertEquals(15000.0, $disbursed);
        $this->assertEquals(15000.0, $repaid);
    }

    public function test_lending_cash_repayment_and_cash_topup_block_delete(): void
    {
        $lendings = app(LendingService::class);
        $lending = $lendings->create([
            'borrower_name' => 'Cash Borrower',
            'principal_amount' => 8000, 'outstanding_balance' => 8000,
        ], $this->account->id);
        $this->assertEquals(2000.0, (float) $this->account->fresh()->balance);

        // Cash repayment (no account): outstanding drops, bank untouched.
        $lendings->recordRepayment($lending, 3000, null);
        $this->assertEquals(5000.0, (float) $lending->fresh()->outstanding_balance);
        $this->expect422(fn () => $lendings->delete($lending->fresh()));

        // Settle the rest in cash, then deletion is money-neutral.
        $lendings->recordRepayment($lending->fresh(), 5000, null);
        $this->assertTrue($lendings->delete($lending->fresh()));
        $this->assertEquals(2000.0, (float) $this->account->fresh()->balance);
        $this->assertRecalcAgrees($this->account);

        // Cash top-up is likewise invisible to the ledger and blocks delete.
        $lending2 = $lendings->create([
            'borrower_name' => 'Topup Borrower',
            'principal_amount' => 5000, 'outstanding_balance' => 5000,
        ], $this->account->id);
        $lendings->topUp($lending2, 2000, null);
        $this->assertEquals(7000.0, (float) $lending2->fresh()->outstanding_balance);
        $this->expect422(fn () => $lendings->delete($lending2->fresh()));
    }

    public function test_deleting_debt_with_trashed_linked_account_still_reverses(): void
    {
        $debts = app(DebtService::class);
        $debt = $debts->create([
            'name' => 'Trash Loan', 'type' => 'personal_loan',
            'total_amount' => 7000, 'current_balance' => 7000, 'status' => 'active',
        ], $this->account->id);
        $this->assertEquals(17000.0, (float) $this->account->fresh()->balance);

        $this->account->delete();
        $this->assertTrue($debts->delete($debt->fresh()));

        $trashed = Account::withTrashed()->findOrFail($this->account->id);
        $this->assertEquals(10000.0, (float) $trashed->balance);

        $trashed->restore();
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);
        $this->assertRecalcAgrees($this->account);
    }

    public function test_create_with_trashed_account_is_rejected_not_silently_skipped(): void
    {
        $this->account->delete();

        $this->expect422(fn () => app(DebtService::class)->create([
            'name' => 'Bad Debt', 'type' => 'personal_loan',
            'total_amount' => 1000, 'current_balance' => 1000,
        ], $this->account->id));
        $this->assertSame(0, Debt::where('name', 'Bad Debt')->count());

        $this->expect422(fn () => app(LendingService::class)->create([
            'borrower_name' => 'Bad Borrower',
            'principal_amount' => 1000, 'outstanding_balance' => 1000,
        ], $this->account->id));
        $this->assertSame(0, Lending::where('borrower_name', 'Bad Borrower')->count());
    }

    public function test_settled_debt_with_mixed_account_payments_can_be_deleted(): void
    {
        $second = Account::create([
            'user_id' => $this->user->id, 'name' => 'Second',
            'type' => 'bank', 'balance' => 50000, 'initial_balance' => 50000,
            'currency' => 'BDT', 'is_active' => true, 'include_in_net_worth' => true,
        ]);
        $second->forceFill(['user_id' => $this->user->id])->save();

        $debts = app(DebtService::class);
        $debt = $debts->create([
            'name' => 'Mixed Loan', 'type' => 'personal_loan',
            'total_amount' => 20000, 'current_balance' => 20000, 'status' => 'active',
        ], $this->account->id);

        $debts->recordPayment($debt, 5000, $second->id);
        $this->expect422(fn () => $debts->delete($debt->fresh()));

        $debts->recordPayment($debt->fresh(), 15000, $second->id);
        $this->assertSame('paid_off', $debt->fresh()->status);
        $this->assertTrue($debts->delete($debt->fresh()));

        // Issuance stayed in Main; both payments left Second; nothing to reverse.
        $this->assertEquals(30000.0, (float) $this->account->fresh()->balance);
        $this->assertEquals(30000.0, (float) $second->fresh()->balance);
    }

    public function test_lending_writeoff_is_virtual_and_recalc_stable(): void
    {
        $lendings = app(LendingService::class);
        $lending = $lendings->create([
            'borrower_name' => 'Lost Borrower',
            'principal_amount' => 4000, 'outstanding_balance' => 4000,
        ], $this->account->id);
        $this->assertEquals(6000.0, (float) $this->account->fresh()->balance);

        $lendings->writeOff($lending, 'Lost contact');

        $this->assertSame('written_off', $lending->fresh()->status);
        $this->assertEquals(6000.0, (float) $this->account->fresh()->balance);
        $this->assertSame(1, Transaction::where('lending_id', $lending->id)
            ->where('metadata->lending_action', 'write_off')->count());
        $this->assertRecalcAgrees($this->account);
    }
}
