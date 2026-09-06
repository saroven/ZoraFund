<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Insight\Models\Insight;
use App\Modules\Insight\Services\InsightEngine;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class LedgerIntegrityTest extends TestCase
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
            'name' => 'Main',
            'type' => 'bank',
            'balance' => 100000,
            'initial_balance' => 100000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);
    }

    // ─── C1: insight dedup ────────────────────────────────────

    public function test_analyze_does_not_duplicate_high_spending_insight(): void
    {
        $food = Category::create(['user_id' => $this->user->id, 'name' => 'Food', 'type' => 'expense']);
        $other = Category::create(['user_id' => $this->user->id, 'name' => 'Other', 'type' => 'expense']);

        foreach ([['cat' => $food->id, 'amount' => 8000], ['cat' => $other->id, 'amount' => 1000]] as $row) {
            Transaction::create([
                'user_id' => $this->user->id,
                'account_id' => $this->account->id,
                'category_id' => $row['cat'],
                'type' => 'debit',
                'amount' => $row['amount'],
                'transaction_date' => now()->toDateString(),
            ]);
        }

        $engine = app(InsightEngine::class);
        $engine->analyze($this->user->id);
        $engine->analyze($this->user->id);

        $this->assertEquals(1, Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'high_spending')
            ->count());
    }

    public function test_rerun_preserves_read_status(): void
    {
        $food = Category::create(['user_id' => $this->user->id, 'name' => 'Food', 'type' => 'expense']);
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $food->id,
            'type' => 'debit',
            'amount' => 5000,
            'transaction_date' => now()->toDateString(),
        ]);

        $engine = app(InsightEngine::class);
        $engine->analyze($this->user->id);

        $insight = Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'high_spending')
            ->firstOrFail();
        $insight->update(['is_read' => true]);

        $engine->analyze($this->user->id);

        $this->assertEquals(1, Insight::withoutGlobalScopes()
            ->where('user_id', $this->user->id)
            ->where('type', 'high_spending')
            ->count());
        $this->assertTrue($insight->fresh()->is_read);
    }

    // ─── C2: debt_id hardening ────────────────────────────────

    public function test_store_rejects_debt_id(): void
    {
        $debt = Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Loan',
            'type' => 'personal_loan',
            'total_amount' => 10000,
            'current_balance' => 10000,
            'status' => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 100,
            'transaction_date' => now()->toDateString(),
            'debt_id' => $debt->id,
        ]);

        $response->assertSessionHasErrors('debt_id');
        $this->assertDatabaseMissing('transactions', ['debt_id' => $debt->id, 'amount' => 100]);
    }

    public function test_cannot_update_or_delete_debt_linked_transaction(): void
    {
        $this->actingAs($this->user);

        $debt = app(DebtService::class)->recordPayment(
            Debt::create([
                'user_id' => $this->user->id,
                'name' => 'Card',
                'type' => 'credit_card',
                'total_amount' => 20000,
                'current_balance' => 20000,
                'status' => 'active',
            ]),
            5000,
            $this->account->id
        );

        $linked = Transaction::withoutGlobalScopes()->where('debt_id', $debt->id)->firstOrFail();
        $balanceBefore = $this->account->fresh()->balance;

        $service = app(TransactionService::class);

        try {
            $service->update($linked, ['description' => 'hijack']);
            $this->fail('Expected 422 when updating debt-linked transaction.');
        } catch (HttpException $e) {
            $this->assertEquals(422, $e->getStatusCode());
        }

        try {
            $service->delete($linked);
            $this->fail('Expected 422 when deleting debt-linked transaction.');
        } catch (HttpException $e) {
            $this->assertEquals(422, $e->getStatusCode());
        }

        // Ledger untouched.
        $this->assertEquals(15000, (float) $debt->fresh()->current_balance);
        $this->assertEquals($balanceBefore, $this->account->fresh()->balance);
    }

    public function test_debt_id_has_fk_with_null_on_delete(): void
    {
        $fks = Schema::getForeignKeys('transactions');
        $debtFk = collect($fks)->firstWhere('columns', ['debt_id']);

        $this->assertNotNull($debtFk, 'transactions.debt_id foreign key missing.');
        $this->assertEquals('debts', $debtFk['foreign_table']);
        $this->assertEquals('set null', strtolower($debtFk['on_delete'] ?? $debtFk['onDelete'] ?? ''));
    }
}
