<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Services\AccountService;
use App\Modules\Budget\Models\Budget;
use App\Modules\Budget\Services\BudgetService;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Insight\Models\Insight;
use App\Modules\Insight\Services\InsightEngine;
use App\Modules\Recurring\Jobs\ProcessRecurringTransactionsJob;
use App\Modules\Snapshot\Services\SnapshotService;
use App\Modules\Transaction\Events\TransactionCreated;
use App\Modules\Transaction\Events\TransactionDeleted;
use App\Modules\Transaction\Events\TransactionUpdated;
use App\Modules\Transaction\Listeners\TriggerInsightCheck;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Contracts\Events\ShouldHandleEventsAfterCommit;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Queue\Middleware\WithoutOverlapping;
use Illuminate\Support\Facades\Event;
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

    // ─── Phase 2: policies + ownership ──────────────────────────

    public function test_owner_can_update_own_transaction_and_cross_user_is_hidden(): void
    {
        $tx = Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 500,
            'transaction_date' => now()->toDateString(),
        ]);

        // Owner flow works now that policies are registered (was 500 before C3).
        $response = $this->actingAs($this->user)->put(route('transactions.update', $tx->id), [
            'description' => 'updated',
        ]);
        $response->assertRedirect();

        $other = User::factory()->create();
        $response = $this->actingAs($other)->put(route('transactions.update', $tx->id), [
            'description' => 'hijack',
        ]);
        $response->assertNotFound();

        $response = $this->actingAs($other)->get(route('transactions.show', $tx->id));
        $response->assertNotFound();
    }

    public function test_debt_delete_blocked_when_payments_came_from_other_accounts(): void
    {
        $this->actingAs($this->user);

        $second = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Second',
            'type' => 'bank',
            'balance' => 50000,
            'initial_balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        $debt = Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Mixed Loan',
            'type' => 'personal_loan',
            'total_amount' => 20000,
            'current_balance' => 20000,
            'status' => 'active',
            'linked_account_id' => $this->account->id,
        ]);

        app(DebtService::class)->recordPayment($debt, 5000, $second->id);

        $response = $this->delete(route('debts.destroy', $debt->id));
        $response->assertStatus(422);
        $this->assertDatabaseHas('debts', ['id' => $debt->id]);
    }

    public function test_recurring_job_has_overlap_protection(): void
    {
        $middleware = (new ProcessRecurringTransactionsJob)->middleware();
        $this->assertNotEmpty($middleware);
        $this->assertTrue(collect($middleware)->contains(
            fn ($m) => $m instanceof WithoutOverlapping
        ));
    }

    public function test_insight_listener_covers_create_update_delete_after_commit(): void
    {
        $listener = TriggerInsightCheck::class;
        $this->assertTrue(is_a($listener, ShouldQueue::class, true));
        $this->assertTrue(is_a($listener, ShouldHandleEventsAfterCommit::class, true));

        foreach ([
            TransactionCreated::class,
            TransactionUpdated::class,
            TransactionDeleted::class,
        ] as $event) {
            $this->assertTrue(
                Event::hasListeners($event),
                "No listener registered for {$event}."
            );
        }

        $param = (new \ReflectionMethod($listener, 'handle'))->getParameters()[0]->getType();
        $accepted = $param instanceof \ReflectionUnionType
            ? collect($param->getTypes())->map(fn ($t) => $t->getName())->all()
            : [$param->getName()];
        foreach (['TransactionCreated', 'TransactionUpdated', 'TransactionDeleted'] as $short) {
            $this->assertTrue(
                collect($accepted)->contains(fn ($n) => str_ends_with($n, $short)),
                "handle() does not accept {$short} (would TypeError)."
            );
        }
    }

    public function test_net_worth_may_be_negative_and_snapshot_agrees(): void
    {
        $debt = Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Big Loan',
            'type' => 'personal_loan',
            'total_amount' => 200000,
            'current_balance' => 200000,
            'status' => 'active',
        ]);

        $worth = app(AccountService::class)->getNetWorthFor($this->user->id);
        $this->assertEquals(100000 - 200000, $worth);

        $snapshot = app(SnapshotService::class)->generateDaily($this->user->id);
        $this->assertEquals($worth, (float) $snapshot->total_net_worth);

        // Deleting debt must restore Net Worth
        $debt->delete();
        $this->assertEquals(100000, app(AccountService::class)->getNetWorthFor($this->user->id));
    }

    public function test_transaction_csv_export_streams_rows(): void
    {
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'credit',
            'amount' => 1000,
            'transaction_date' => now()->toDateString(),
        ]);

        $response = $this->actingAs($this->user)->get(route('transactions.export', ['limit' => 10]));
        $response->assertOk();
        $this->assertStringContainsString('text/csv', $response->headers->get('Content-Type'));
    }

    public function test_budget_overrun_goes_negative_and_uncategorized_counts(): void
    {
        $food = Category::create(['user_id' => $this->user->id, 'name' => 'Food', 'type' => 'expense']);
        $month = now()->format('Y-m');
        Budget::create([
            'user_id' => $this->user->id,
            'category_id' => $food->id,
            'amount' => 1000,
            'month' => $month,
        ]);
        foreach ([['cat' => $food->id, 'amount' => 1500], ['cat' => null, 'amount' => 200]] as $row) {
            Transaction::create([
                'user_id' => $this->user->id,
                'account_id' => $this->account->id,
                'category_id' => $row['cat'],
                'type' => 'debit',
                'amount' => $row['amount'],
                'transaction_date' => now()->toDateString(),
            ]);
        }

        $overview = app(BudgetService::class)
            ->getMonthlyBudgetOverview($this->user->id, $month);

        $this->assertEquals(-500.0, $overview['remaining_budget']);
        $this->assertEquals(200.0, $overview['uncategorized_spent']);
        $this->assertEquals(1700.0, $overview['total_spent']);
    }

    public function test_monthly_trend_zero_fills_and_honors_custom_range(): void
    {
        $service = app(TransactionService::class);
        $from = now()->subMonths(2)->startOfMonth()->toDateString();
        $to = now()->endOfMonth()->toDateString();

        $trend = $service->getMonthlyTrend(6, $from, $to);

        $this->assertGreaterThanOrEqual(3, $trend->count());
        $this->assertTrue($trend->pluck('month')->contains(now()->format('Y-m')));
        foreach ($trend as $point) {
            $this->assertArrayHasKey('income', $point);
            $this->assertArrayHasKey('expense', $point);
            $this->assertArrayHasKey('net', $point);
        }
    }
}
