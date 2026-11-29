<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Services\AccountService;
use App\Modules\Lending\Models\Lending;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class LendingTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Account $account;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'bKash Wallet',
            'type' => 'wallet',
            'balance' => 10000,
            'initial_balance' => 10000,
            'include_in_net_worth' => true,
        ]);
    }

    public function test_user_can_view_lendings_index_page(): void
    {
        Lending::create([
            'user_id' => $this->user->id,
            'borrower_name' => 'Rahim',
            'principal_amount' => 1500,
            'outstanding_balance' => 1500,
            'lent_on' => now()->toDateString(),
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->get(route('lendings.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Lendings/Index')
            ->has('lendings', 1)
            ->has('summary')
        );
    }

    public function test_creating_lending_debits_account_and_records_transaction(): void
    {
        $response = $this->actingAs($this->user)->post(route('lendings.store'), [
            'borrower_name' => 'Rahim',
            'borrower_contact' => '01700000000',
            'purpose' => 'Emergency',
            'principal_amount' => 500,
            'lent_on' => now()->toDateString(),
            'account_id' => $this->account->id,
        ]);

        $response->assertRedirect();
        $this->assertEquals(9500.0, (float) $this->account->fresh()->balance);

        $lending = Lending::where('user_id', $this->user->id)->firstOrFail();
        $this->assertEquals(500.0, (float) $lending->principal_amount);
        $this->assertEquals(500.0, (float) $lending->outstanding_balance);

        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'lending_id' => $lending->id,
            'type' => 'debit',
            'amount' => 500,
        ]);
    }

    public function test_multi_disbursement_top_up_and_repayment_flow(): void
    {
        // Day 1: Lend 500
        $this->actingAs($this->user)->post(route('lendings.store'), [
            'borrower_name' => 'Karim',
            'principal_amount' => 500,
            'lent_on' => now()->toDateString(),
            'account_id' => $this->account->id,
        ]);

        $lending = Lending::where('borrower_name', 'Karim')->firstOrFail();

        // Day 2: Give 1000 more
        $this->actingAs($this->user)->post(route('lendings.top-up', $lending->id), [
            'amount' => 1000,
            'account_id' => $this->account->id,
        ])->assertRedirect();

        // Day 5: Give 500 more
        $this->actingAs($this->user)->post(route('lendings.top-up', $lending->id), [
            'amount' => 500,
            'account_id' => $this->account->id,
        ])->assertRedirect();

        $lending->refresh();
        $this->assertEquals(2000.0, (float) $lending->principal_amount);
        $this->assertEquals(2000.0, (float) $lending->outstanding_balance);
        $this->assertEquals(8000.0, (float) $this->account->fresh()->balance);

        // Partial repayment: 800
        $this->actingAs($this->user)->post(route('lendings.repayment', $lending->id), [
            'amount' => 800,
            'account_id' => $this->account->id,
        ])->assertRedirect();

        $lending->refresh();
        $this->assertEquals(1200.0, (float) $lending->outstanding_balance);
        $this->assertEquals('active', $lending->status);
        $this->assertEquals(8800.0, (float) $this->account->fresh()->balance);

        // Final repayment: 1200 -> settled
        $this->actingAs($this->user)->post(route('lendings.repayment', $lending->id), [
            'amount' => 1200,
            'account_id' => $this->account->id,
        ])->assertRedirect();

        $lending->refresh();
        $this->assertEquals(0.0, (float) $lending->outstanding_balance);
        $this->assertEquals('settled', $lending->status);
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);
    }

    public function test_write_off_marks_loan_as_lost_without_changing_account_balance(): void
    {
        $this->actingAs($this->user)->post(route('lendings.store'), [
            'borrower_name' => 'Jamal',
            'principal_amount' => 2000,
            'lent_on' => now()->toDateString(),
            'account_id' => $this->account->id,
        ]);

        $lending = Lending::where('borrower_name', 'Jamal')->firstOrFail();
        $this->assertEquals(8000.0, (float) $this->account->fresh()->balance);

        $this->actingAs($this->user)->post(route('lendings.write-off', $lending->id), [
            'reason' => 'Lost contact',
        ])->assertRedirect();

        $lending->refresh();
        $this->assertEquals('written_off', $lending->status);
        $this->assertEquals(0.0, (float) $lending->outstanding_balance);
        // Account balance must remain 8000 (cash already left when lent)
        $this->assertEquals(8000.0, (float) $this->account->fresh()->balance);
    }

    public function test_delete_reverses_when_no_repayments_and_blocks_when_repayments_exist(): void
    {
        $this->actingAs($this->user)->post(route('lendings.store'), [
            'borrower_name' => 'Sajib',
            'principal_amount' => 1000,
            'lent_on' => now()->toDateString(),
            'account_id' => $this->account->id,
        ]);

        $lending = Lending::where('borrower_name', 'Sajib')->firstOrFail();
        $this->assertEquals(9000.0, (float) $this->account->fresh()->balance);

        // Delete with no repayments -> reverses 1000 back to account
        $this->actingAs($this->user)->delete(route('lendings.destroy', $lending->id))
            ->assertRedirect();

        $this->assertSoftDeleted('lendings', ['id' => $lending->id]);
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);

        // Now create another lending, record partial repayment, and try to delete -> blocked (422)
        $this->actingAs($this->user)->post(route('lendings.store'), [
            'borrower_name' => 'Tariq',
            'principal_amount' => 1000,
            'lent_on' => now()->toDateString(),
            'account_id' => $this->account->id,
        ]);
        $lending2 = Lending::where('borrower_name', 'Tariq')->firstOrFail();

        $this->actingAs($this->user)->post(route('lendings.repayment', $lending2->id), [
            'amount' => 300,
            'account_id' => $this->account->id,
        ]);

        $this->actingAs($this->user)->delete(route('lendings.destroy', $lending2->id))
            ->assertStatus(422);
    }

    public function test_lending_transactions_do_not_pollute_monthly_expense_or_income_totals(): void
    {
        $this->actingAs($this->user)->post(route('lendings.store'), [
            'borrower_name' => 'Nabil',
            'principal_amount' => 3000,
            'lent_on' => now()->toDateString(),
            'account_id' => $this->account->id,
        ]);

        $lending = Lending::where('borrower_name', 'Nabil')->firstOrFail();

        $this->actingAs($this->user)->post(route('lendings.repayment', $lending->id), [
            'amount' => 1000,
            'account_id' => $this->account->id,
        ]);

        $totals = app(TransactionService::class)->getMonthlyTotals(now()->year, now()->month, $this->user->id);
        $this->assertEquals(0.0, $totals['income']);
        $this->assertEquals(0.0, $totals['expense']);
    }

    public function test_net_worth_respects_include_in_net_worth_toggle(): void
    {
        $accountService = app(AccountService::class);

        // Default OFF: lending 2000 reduces cash by 2000 and does NOT add receivable -> net worth = 8000
        $this->actingAs($this->user)->post(route('lendings.store'), [
            'borrower_name' => 'Informal Friend',
            'principal_amount' => 2000,
            'lent_on' => now()->toDateString(),
            'account_id' => $this->account->id,
            'include_in_net_worth' => false,
        ]);
        $this->assertEquals(8000.0, $accountService->getNetWorthFor($this->user->id));

        // Toggle ON: lending 1000 reduces cash by 1000 AND adds 1000 receivable -> net worth stays 8000
        $this->actingAs($this->user)->post(route('lendings.store'), [
            'borrower_name' => 'Formal Loan',
            'principal_amount' => 1000,
            'lent_on' => now()->toDateString(),
            'account_id' => $this->account->id,
            'include_in_net_worth' => true,
        ]);
        $this->assertEquals(8000.0, $accountService->getNetWorthFor($this->user->id));
    }

    public function test_lending_transaction_cannot_be_deleted_directly_via_transaction_service(): void
    {
        $this->actingAs($this->user)->post(route('lendings.store'), [
            'borrower_name' => 'Hasan',
            'principal_amount' => 500,
            'lent_on' => now()->toDateString(),
            'account_id' => $this->account->id,
        ]);

        $tx = Transaction::where('user_id', $this->user->id)->whereNotNull('lending_id')->firstOrFail();

        $this->expectException(HttpException::class);
        app(TransactionService::class)->delete($tx);
    }

    public function test_api_endpoints_work_for_lending_lifecycle(): void
    {
        Sanctum::actingAs($this->user);

        $createRes = $this->postJson('/api/v1/lendings', [
            'borrower_name' => 'API Borrower',
            'principal_amount' => 1000,
            'account_id' => $this->account->id,
        ]);

        $createRes->assertStatus(201)
            ->assertJsonPath('data.borrower_name', 'API Borrower');

        $id = $createRes->json('data.id');

        $this->postJson("/api/v1/lendings/{$id}/top-up", [
            'amount' => 500,
            'account_id' => $this->account->id,
        ])->assertStatus(200)
            ->assertJsonPath('data.principal_amount', 1500);

        $this->postJson("/api/v1/lendings/{$id}/repayments", [
            'amount' => 1500,
            'account_id' => $this->account->id,
        ])->assertStatus(200)
            ->assertJsonPath('data.lending.status', 'settled');
    }
}
