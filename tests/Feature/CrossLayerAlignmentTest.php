<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Services\AccountService;
use App\Modules\Budget\Services\BudgetService;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Debt\Services\PayoffSimulatorService;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Services\GoalService;
use App\Modules\HealthScore\Services\HealthScoreService;
use App\Modules\Insight\Models\Insight;
use App\Modules\Lending\Models\Lending;
use App\Modules\Lending\Services\LendingService;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Tests\TestCase;

class CrossLayerAlignmentTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Account $account;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
        $this->account = $this->makeAccount($this->user, 'Main', 10000);
    }

    private function makeAccount(User $user, string $name, float $balance): Account
    {
        $account = Account::create([
            'user_id' => $user->id,
            'name' => $name,
            'type' => 'bank',
            'balance' => $balance,
            'initial_balance' => $balance,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);
        $account->forceFill(['user_id' => $user->id])->save();

        return $account;
    }

    private function makeTx(array $data): Transaction
    {
        $tx = new Transaction($data);
        $tx->user_id = $data['user_id'] ?? $this->user->id;
        $tx->save();

        return $tx;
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

    private function syncBatch(User $user, array $mutations): array
    {
        return $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/sync/batch', ['mutations' => $mutations])
            ->json('data.results') ?? [];
    }

    public function test_sync_create_with_foreign_uuid_does_not_leak_other_users_record(): void
    {
        $other = User::factory()->create();
        $otherAccount = $this->makeAccount($other, 'Other Secret', 777);

        $results = $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(),
            'entity' => 'account',
            'action' => 'create',
            'entity_id' => $otherAccount->id,
            'client_updated_at' => now()->toIso8601String(),
            'payload' => ['name' => 'Hijack', 'type' => 'bank', 'balance' => 999, 'initial_balance' => 999],
        ]]);

        $this->assertNotSame('success', $results[0]['status'] ?? null);
        $encoded = json_encode($results);
        $this->assertStringNotContainsString('Other Secret', $encoded);
        $this->assertSame('Other Secret', $otherAccount->fresh()->name);
    }

    public function test_sync_nulls_foreign_category_but_allows_system_category(): void
    {
        $this->actingAs($this->user);
        $other = User::factory()->create();
        $otherCategory = Category::create([
            'user_id' => $other->id, 'name' => 'Not Yours', 'type' => 'expense',
        ]);
        $otherCategory->forceFill(['user_id' => $other->id])->save();
        $systemCategory = Category::create([
            'name' => 'System Food', 'type' => 'expense', 'is_system' => true,
        ]);

        $foreignTxId = (string) Str::uuid();
        $systemTxId = (string) Str::uuid();
        $now = now()->toIso8601String();

        $this->syncBatch($this->user, [
            [
                'client_id' => (string) Str::uuid(), 'entity' => 'transaction', 'action' => 'create',
                'entity_id' => $foreignTxId, 'client_updated_at' => $now,
                'payload' => [
                    'account_id' => $this->account->id, 'category_id' => $otherCategory->id,
                    'type' => 'debit', 'amount' => 100, 'transaction_date' => now()->toDateString(),
                ],
            ],
            [
                'client_id' => (string) Str::uuid(),
                'entity' => 'transaction', 'action' => 'create',
                'entity_id' => $systemTxId, 'client_updated_at' => $now,
                'payload' => [
                    'account_id' => $this->account->id, 'category_id' => $systemCategory->id,
                    'type' => 'debit', 'amount' => 50, 'transaction_date' => now()->toDateString(),
                ],
            ],
        ]);

        $this->assertDatabaseHas('transactions', ['id' => $foreignTxId, 'category_id' => null]);
        $this->assertDatabaseHas('transactions', ['id' => $systemTxId, 'category_id' => $systemCategory->id]);
    }

    public function test_sync_redelete_does_not_double_reverse_balance(): void
    {
        $this->actingAs($this->user);
        $tx = app(TransactionService::class)->create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 500,
            'transaction_date' => now()->toDateString(),
            'description' => 'to be deleted twice',
        ]);
        $this->assertEquals(9500.0, (float) $this->account->fresh()->balance);

        $now = now()->toIso8601String();
        $delete = fn () => [
            'client_id' => (string) Str::uuid(), 'entity' => 'transaction', 'action' => 'delete',
            'entity_id' => $tx->id, 'client_updated_at' => $now, 'payload' => ['id' => $tx->id],
        ];
        $results = $this->syncBatch($this->user, [$delete(), $delete()]);
        $this->assertCount(2, $results);

        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);
    }

    public function test_sync_debt_create_respects_plan_limit(): void
    {
        foreach (range(1, 3) as $i) {
            Debt::create([
                'user_id' => $this->user->id, 'name' => "Debt {$i}", 'type' => 'personal_loan',
                'total_amount' => 1000, 'current_balance' => 1000, 'status' => 'active',
            ])->forceFill(['user_id' => $this->user->id])->save();
        }

        $results = $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(),
            'entity' => 'debt',
            'action' => 'create',
            'entity_id' => (string) Str::uuid(),
            'client_updated_at' => now()->toIso8601String(),
            'payload' => [
                'name' => 'Extra Debt', 'type' => 'personal_loan',
                'total_amount' => 1000, 'current_balance' => 1000, 'status' => 'active',
            ],
        ]]);

        $this->assertSame('validation_error', $results[0]['status'] ?? null);
        $this->assertSame(3, Debt::where('user_id', $this->user->id)->count());
    }

    public function test_recalculate_balance_ignores_virtual_allocations(): void
    {
        $this->actingAs($this->user);
        $goal = Goal::create([
            'user_id' => $this->user->id, 'name' => 'Trip',
            'target_amount' => 50000, 'current_amount' => 0, 'status' => 'active',
        ]);
        $goal->forceFill(['user_id' => $this->user->id])->save();

        app(GoalService::class)->addDeposit($goal, 2000, $this->account->id);
        $goal->refresh();
        app(GoalService::class)->withdraw($goal, 500, $this->account->id);

        app(TransactionService::class)->create([
            'user_id' => $this->user->id, 'account_id' => $this->account->id,
            'type' => 'debit', 'amount' => 300, 'transaction_date' => now()->toDateString(),
        ]);
        $this->assertEquals(9700.0, (float) $this->account->fresh()->balance);

        $recalculated = app(AccountService::class)->recalculateBalance($this->account->fresh());
        $this->assertEquals(9700.0, (float) $recalculated->balance);
    }

    public function test_net_worth_excludes_soft_deleted_records(): void
    {
        $debt = Debt::create([
            'user_id' => $this->user->id, 'name' => 'Loan', 'type' => 'personal_loan',
            'total_amount' => 2000, 'current_balance' => 2000, 'status' => 'active',
        ]);
        $debt->forceFill(['user_id' => $this->user->id])->save();

        $service = app(AccountService::class);
        $this->assertEquals(8000.0, $service->getNetWorthFor($this->user->id));

        $debt->delete();
        $this->assertEquals(10000.0, $service->getNetWorthFor($this->user->id));

        $this->account->delete();
        $this->assertEquals(0.0, $service->getNetWorthFor($this->user->id));
    }

    public function test_purge_preserves_incoming_transfer_with_null_destination(): void
    {
        $this->actingAs($this->user);
        $source = $this->makeAccount($this->user, 'Source', 10000);

        $tx = app(TransactionService::class)->create([
            'user_id' => $this->user->id, 'account_id' => $source->id,
            'to_account_id' => $this->account->id, 'type' => 'transfer', 'amount' => 2000,
            'transaction_date' => now()->toDateString(),
        ]);
        $this->assertEquals(8000.0, (float) $source->fresh()->balance);

        app(AccountService::class)->purge($this->account->fresh());

        $this->assertNull(Account::find($this->account->id));
        $preserved = Transaction::find($tx->id);
        $this->assertNotNull($preserved);
        $this->assertNull($preserved->to_account_id);
        $this->assertEquals(8000.0, (float) $source->fresh()->balance);
    }

    public function test_health_score_uses_trailing_30d_window_and_explicit_user(): void
    {
        $this->makeTx([
            'account_id' => $this->account->id, 'type' => 'credit', 'amount' => 5000,
            'transaction_date' => now()->subDays(10)->toDateString(),
        ]);
        $this->makeTx([
            'account_id' => $this->account->id, 'type' => 'credit', 'amount' => 7000,
            'transaction_date' => now()->subDays(40)->toDateString(),
        ]);

        // No authenticated user (queued-job context).
        $this->assertNull(auth()->id());

        $service = app(HealthScoreService::class);
        $raw = $service->fetchRawData($this->user->id);
        $this->assertEquals(5000.0, (float) $raw['monthly']['income']);

        $snapshot = $service->recordSnapshot($this->user);
        $this->assertGreaterThan(0, $snapshot->score);
    }

    public function test_transfer_fee_follows_update_and_delete(): void
    {
        $this->actingAs($this->user);
        $dest = $this->makeAccount($this->user, 'Dest', 1000);
        $txService = app(TransactionService::class);

        $tx = $txService->create([
            'user_id' => $this->user->id, 'account_id' => $this->account->id,
            'to_account_id' => $dest->id, 'type' => 'transfer', 'amount' => 2000,
            'transaction_date' => now()->toDateString(), 'fee_amount' => 50,
        ]);
        $this->assertEquals(7950.0, (float) $this->account->fresh()->balance);
        $this->assertEquals(3000.0, (float) $dest->fresh()->balance);

        $txService->update($tx->fresh(), ['amount' => 1000, 'fee_amount' => 25]);
        $this->assertEquals(8975.0, (float) $this->account->fresh()->balance);
        $this->assertEquals(2000.0, (float) $dest->fresh()->balance);

        $txService->delete($tx->fresh());
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);
        $this->assertEquals(1000.0, (float) $dest->fresh()->balance);
        $this->assertSame(0, Transaction::where('metadata->transfer_id', $tx->id)->count());
    }

    public function test_goal_allocation_transaction_cannot_be_edited_or_deleted(): void
    {
        $this->actingAs($this->user);
        $goal = Goal::create([
            'user_id' => $this->user->id, 'name' => 'Car',
            'target_amount' => 50000, 'current_amount' => 0, 'status' => 'active',
        ]);
        $goal->forceFill(['user_id' => $this->user->id])->save();
        app(GoalService::class)->addDeposit($goal, 1000, $this->account->id);

        $allocTx = Transaction::where('metadata->goal_id', $goal->id)->firstOrFail();
        $service = app(TransactionService::class);

        $this->expect422(fn () => $service->update($allocTx, ['description' => 'hijack']));
        $this->expect422(fn () => $service->delete($allocTx));
        $this->assertEquals(1000.0, (float) $goal->fresh()->current_amount);
    }

    public function test_api_debt_store_enforces_limit_and_update_blocks_paid_off(): void
    {
        foreach (range(1, 3) as $i) {
            Debt::create([
                'user_id' => $this->user->id, 'name' => "Debt {$i}", 'type' => 'personal_loan',
                'total_amount' => 1000, 'current_balance' => 1000, 'status' => 'active',
            ])->forceFill(['user_id' => $this->user->id])->save();
        }

        $this->actingAs($this->user, 'sanctum')
            ->postJson('/api/v1/debts', [
                'name' => 'Extra', 'type' => 'personal_loan', 'total_amount' => 1000,
            ])
            ->assertStatus(403);

        $debt = Debt::where('user_id', $this->user->id)->firstOrFail();
        $this->actingAs($this->user, 'sanctum')
            ->putJson("/api/v1/debts/{$debt->id}", ['status' => 'paid_off'])
            ->assertStatus(422);
        $this->actingAs($this->user, 'sanctum')
            ->putJson("/api/v1/debts/{$debt->id}", ['current_balance' => 5])
            ->assertStatus(422);
    }

    public function test_goal_withdraw_writes_allocation_and_guards_amounts(): void
    {
        $this->actingAs($this->user);
        $goal = Goal::create([
            'user_id' => $this->user->id, 'name' => 'House',
            'target_amount' => 50000, 'current_amount' => 0, 'status' => 'active',
        ]);
        $goal->forceFill(['user_id' => $this->user->id])->save();
        $service = app(GoalService::class);
        $service->addDeposit($goal, 1000, $this->account->id);

        $this->expect422(fn () => $service->addDeposit($goal->fresh(), -100, $this->account->id));
        $this->expect422(fn () => $service->withdraw($goal->fresh(), 999999, $this->account->id));

        $service->withdraw($goal->fresh(), 400, $this->account->id);
        $this->assertEquals(600.0, (float) $goal->fresh()->current_amount);
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);
        $this->assertSame(1, Transaction::where('metadata->allocation_action', 'withdrawal')->count());
    }

    public function test_negative_loan_payments_are_rejected_and_rounding_settles(): void
    {
        $debt = Debt::create([
            'user_id' => $this->user->id, 'name' => 'Round', 'type' => 'personal_loan',
            'total_amount' => 0.30, 'current_balance' => 0.30, 'status' => 'active',
        ]);
        $debt->forceFill(['user_id' => $this->user->id])->save();
        $debtService = app(DebtService::class);
        $this->expect422(fn () => $debtService->recordPayment($debt, -50, $this->account->id));

        foreach ([0.10, 0.10, 0.10] as $pay) {
            $debtService->recordPayment($debt->fresh(), $pay, $this->account->id);
        }
        $this->assertEquals(0.0, (float) $debt->fresh()->current_balance);
        $this->assertSame('paid_off', $debt->fresh()->status);

        $lending = Lending::create([
            'user_id' => $this->user->id, 'borrower_name' => 'Borrower',
            'principal_amount' => 1000, 'outstanding_balance' => 1000,
            'lent_on' => now()->toDateString(), 'status' => 'active',
        ]);
        $lending->forceFill(['user_id' => $this->user->id])->save();
        $lendingService = app(LendingService::class);
        $this->expect422(fn () => $lendingService->recordRepayment($lending, -50, $this->account->id));
        $this->expect422(fn () => $lendingService->topUp($lending, 0, $this->account->id));
        $this->assertEquals(1000.0, (float) $lending->fresh()->outstanding_balance);
    }

    public function test_budget_soft_delete_then_recreate_same_month(): void
    {
        $this->actingAs($this->user);
        $category = Category::create(['user_id' => $this->user->id, 'name' => 'Food', 'type' => 'expense']);
        $category->forceFill(['user_id' => $this->user->id])->save();
        $service = app(BudgetService::class);
        $month = now()->format('Y-m');

        $first = $service->setBudget(['category_id' => $category->id, 'month' => $month, 'amount' => 5000]);
        $first->delete();

        $second = $service->setBudget(['category_id' => $category->id, 'month' => $month, 'amount' => 6000]);
        $this->assertNotSame($first->id, $second->id);
        $this->assertEquals(6000.0, (float) $second->fresh()->amount);
    }

    public function test_budget_history_includes_last_day_of_month_spend(): void
    {
        $this->actingAs($this->user);
        $category = Category::create(['user_id' => $this->user->id, 'name' => 'Rent', 'type' => 'expense']);
        $category->forceFill(['user_id' => $this->user->id])->save();

        $this->makeTx([
            'account_id' => $this->account->id, 'category_id' => $category->id,
            'type' => 'debit', 'amount' => 123,
            'transaction_date' => now()->endOfMonth()->toDateString(),
        ]);

        $detail = app(BudgetService::class)
            ->getCategoryBudgetDetail($this->user->id, $category->id, now()->format('Y-m'));
        $current = collect($detail['history'])->firstWhere('month', now()->format('Y-m'));
        $this->assertNotNull($current);
        $this->assertEquals(123.0, (float) $current['spent_amount']);
    }

    public function test_payoff_simulator_rolls_leftover_budget_to_next_debt(): void
    {
        $result = app(PayoffSimulatorService::class)->simulate([
            ['id' => 'a', 'name' => 'Small', 'balance' => 100, 'apr' => 0, 'minimum' => 10],
            ['id' => 'b', 'name' => 'Big', 'balance' => 1000, 'apr' => 0, 'minimum' => 10],
        ], 1000, PayoffSimulatorService::STRATEGY_SNOWBALL);

        // Month 1: minimums (10+10), leftover 1000 pays off Small (90) and
        // must roll 910 into Big instead of being discarded.
        $this->assertTrue($result['feasible']);
        $this->assertEquals(80.0, (float) $result['series'][1]['balance']);
        $this->assertEquals(2, $result['months']);
    }

    // ─── Loan money integrity ─────────────────────────────────

    public function test_debt_create_with_account_credits_only_current_balance(): void
    {
        $this->actingAs($this->user);
        $debt = app(DebtService::class)->create([
            'name' => 'Imported Loan', 'type' => 'personal_loan',
            'total_amount' => 800000, 'current_balance' => 600000, 'status' => 'active',
        ], $this->account->id);

        $this->assertEquals(610000.0, (float) $this->account->fresh()->balance);
        $this->assertEquals(10000.0, app(AccountService::class)->getNetWorthFor($this->user->id));

        app(DebtService::class)->delete($debt->fresh());
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);
    }

    public function test_debt_create_rejects_current_above_total_and_update_below_current(): void
    {
        $this->actingAs($this->user);
        $service = app(DebtService::class);
        $this->expect422(fn () => $service->create([
            'name' => 'Bad', 'type' => 'personal_loan',
            'total_amount' => 1000, 'current_balance' => 2000,
        ]));

        $debt = Debt::create([
            'user_id' => $this->user->id, 'name' => 'Ok', 'type' => 'personal_loan',
            'total_amount' => 5000, 'current_balance' => 4000, 'status' => 'active',
        ]);
        $debt->forceFill(['user_id' => $this->user->id])->save();
        $this->expect422(fn () => $service->update($debt, ['total_amount' => 3000]));
    }

    public function test_lending_create_with_account_debits_only_outstanding(): void
    {
        $this->actingAs($this->user);
        app(LendingService::class)->create([
            'borrower_name' => 'Partially Repaid',
            'principal_amount' => 5000, 'outstanding_balance' => 3500,
        ], $this->account->id);

        $this->assertEquals(6500.0, (float) $this->account->fresh()->balance);
    }

    public function test_sync_debt_payment_routes_through_ledger_and_caps_overpay(): void
    {
        $debt = Debt::create([
            'user_id' => $this->user->id, 'name' => 'Sync Loan', 'type' => 'personal_loan',
            'total_amount' => 20000, 'current_balance' => 20000, 'status' => 'active',
            'linked_account_id' => $this->account->id,
        ]);
        $debt->forceFill(['user_id' => $this->user->id])->save();

        $pay = fn (float $amount) => $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'debt', 'action' => 'update',
            'entity_id' => $debt->id, 'client_updated_at' => now()->toIso8601String(),
            'payload' => [
                'current_balance' => max(0, (float) $debt->fresh()->current_balance - $amount),
                'payment_amount' => $amount,
                'payment_account_id' => $this->account->id,
            ],
        ]]);

        $results = $pay(5000);
        $this->assertSame('success', $results[0]['status'] ?? null);
        $this->assertEquals(15000.0, (float) $debt->fresh()->current_balance);
        $this->assertEquals(5000.0, (float) $this->account->fresh()->balance);

        $pay(99999);
        $this->assertEquals(0.0, (float) $debt->fresh()->current_balance);
        $this->assertSame('paid_off', $debt->fresh()->status);
        $this->assertEquals(-10000.0, (float) $this->account->fresh()->balance);
    }

    public function test_sync_debt_update_cannot_set_balance_or_paid_off_directly(): void
    {
        $debt = Debt::create([
            'user_id' => $this->user->id, 'name' => 'Guarded', 'type' => 'personal_loan',
            'total_amount' => 20000, 'current_balance' => 20000, 'status' => 'active',
        ]);
        $debt->forceFill(['user_id' => $this->user->id])->save();

        $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'debt', 'action' => 'update',
            'entity_id' => $debt->id, 'client_updated_at' => now()->toIso8601String(),
            'payload' => ['name' => 'Renamed', 'current_balance' => 1, 'status' => 'paid_off'],
        ]]);

        $debt->refresh();
        $this->assertSame('Renamed', $debt->name);
        $this->assertEquals(20000.0, (float) $debt->current_balance);
        $this->assertSame('active', $debt->status);
    }

    public function test_sync_create_and_delete_debt_moves_linked_account_money(): void
    {
        $debtId = (string) Str::uuid();
        $now = now()->toIso8601String();

        $created = $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'debt', 'action' => 'create',
            'entity_id' => $debtId, 'client_updated_at' => $now,
            'payload' => [
                'name' => 'Synced', 'type' => 'personal_loan',
                'total_amount' => 7000, 'current_balance' => 7000,
                'linked_account_id' => $this->account->id, 'status' => 'active',
            ],
        ]]);
        $this->assertSame('success', $created[0]['status'] ?? null);
        $this->assertEquals(17000.0, (float) $this->account->fresh()->balance);

        $deleted = $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'debt', 'action' => 'delete',
            'entity_id' => $debtId, 'client_updated_at' => now()->toIso8601String(),
            'payload' => ['id' => $debtId],
        ]]);
        $this->assertSame('success', $deleted[0]['status'] ?? null);
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);
        $this->assertSoftDeleted('debts', ['id' => $debtId]);
    }

    public function test_sync_transaction_debt_id_is_stripped_and_lending_balances_are_guarded(): void
    {
        $debt = Debt::create([
            'user_id' => $this->user->id, 'name' => 'Untouched', 'type' => 'personal_loan',
            'total_amount' => 9000, 'current_balance' => 9000, 'status' => 'active',
        ]);
        $debt->forceFill(['user_id' => $this->user->id])->save();

        $txId = (string) Str::uuid();
        $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'transaction', 'action' => 'create',
            'entity_id' => $txId, 'client_updated_at' => now()->toIso8601String(),
            'payload' => [
                'account_id' => $this->account->id, 'debt_id' => $debt->id,
                'type' => 'debit', 'amount' => 400, 'transaction_date' => now()->toDateString(),
            ],
        ]]);
        $this->assertDatabaseHas('transactions', ['id' => $txId, 'debt_id' => null]);
        $this->assertEquals(9000.0, (float) $debt->fresh()->current_balance);

        $lending = Lending::create([
            'user_id' => $this->user->id, 'borrower_name' => 'Borrower',
            'principal_amount' => 1000, 'outstanding_balance' => 1000,
            'lent_on' => now()->toDateString(), 'status' => 'active',
        ]);
        $lending->forceFill(['user_id' => $this->user->id])->save();
        $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'lending', 'action' => 'update',
            'entity_id' => $lending->id, 'client_updated_at' => now()->toIso8601String(),
            'payload' => ['principal_amount' => 1, 'outstanding_balance' => 1],
        ]]);
        $this->assertEquals(1000.0, (float) $lending->fresh()->outstanding_balance);
        $this->assertEquals(1000.0, (float) $lending->fresh()->principal_amount);
    }

    public function test_debt_transactions_do_not_pollute_income_expense_or_budget_totals(): void
    {
        $this->actingAs($this->user);
        $debt = app(DebtService::class)->create([
            'name' => 'Clean Loan', 'type' => 'personal_loan',
            'total_amount' => 20000, 'current_balance' => 20000, 'status' => 'active',
        ], $this->account->id);
        app(DebtService::class)->recordPayment($debt, 5000, $this->account->id);

        $totals = app(TransactionService::class)
            ->getMonthlyTotals(now()->year, now()->month, $this->user->id);
        $this->assertEquals(0.0, $totals['income']);
        $this->assertEquals(0.0, $totals['expense']);

        $overview = app(BudgetService::class)
            ->getMonthlyBudgetOverview($this->user->id, now()->format('Y-m'));
        $this->assertEquals(0.0, $overview['uncategorized_spent']);
        $this->assertEquals(0.0, $overview['total_spent']);
    }

    public function test_paused_debt_counts_in_net_worth_and_summary(): void
    {
        $debt = Debt::create([
            'user_id' => $this->user->id, 'name' => 'Paused Loan', 'type' => 'personal_loan',
            'total_amount' => 3000, 'current_balance' => 3000, 'status' => 'paused',
        ]);
        $debt->forceFill(['user_id' => $this->user->id])->save();

        $this->assertEquals(7000.0, app(AccountService::class)->getNetWorthFor($this->user->id));
        $summary = app(DebtService::class)->getSummary($this->user->id);
        $this->assertEquals(3000.0, $summary['total_liabilities']);
    }

    public function test_sync_account_balances_are_ledger_owned(): void
    {
        $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'account', 'action' => 'update',
            'entity_id' => $this->account->id, 'client_updated_at' => now()->toIso8601String(),
            'payload' => ['name' => 'Renamed', 'balance' => 999999, 'initial_balance' => 1],
        ]]);
        $this->account->refresh();
        $this->assertSame('Renamed', $this->account->name);
        $this->assertEquals(10000.0, (float) $this->account->balance);
        $this->assertEquals(10000.0, (float) $this->account->initial_balance);

        $newId = (string) Str::uuid();
        $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'account', 'action' => 'create',
            'entity_id' => $newId, 'client_updated_at' => now()->toIso8601String(),
            'payload' => [
                'name' => 'Created', 'type' => 'bank', 'currency' => 'BDT',
                'initial_balance' => 5000, 'balance' => 999999,
            ],
        ]]);
        $created = Account::findOrFail($newId);
        $this->assertEquals(5000.0, (float) $created->balance);
        $this->assertEquals(5000.0, (float) $created->initial_balance);
    }

    public function test_sync_goal_deposit_and_withdraw_route_through_service(): void
    {
        $goal = Goal::create([
            'user_id' => $this->user->id, 'name' => 'Trip',
            'target_amount' => 10000, 'current_amount' => 0, 'status' => 'active',
        ]);
        $goal->forceFill(['user_id' => $this->user->id])->save();

        $update = fn (array $payload) => $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'goal', 'action' => 'update',
            'entity_id' => $goal->id, 'client_updated_at' => now()->toIso8601String(),
            'payload' => $payload,
        ]]);

        $update(['deposit_amount' => 2000, 'deposit_account_id' => $this->account->id]);
        $this->assertEquals(2000.0, (float) $goal->fresh()->current_amount);
        $this->assertSame(1, Transaction::where('metadata->goal_id', $goal->id)->count());
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);

        $update(['current_amount' => 9999]);
        $this->assertEquals(2000.0, (float) $goal->fresh()->current_amount);

        $update(['withdraw_amount' => 500, 'withdraw_account_id' => $this->account->id]);
        $this->assertEquals(1500.0, (float) $goal->fresh()->current_amount);
    }

    public function test_sync_insight_create_rejected_and_update_only_is_read(): void
    {
        $insight = new Insight;
        $insight->forceFill([
            'user_id' => $this->user->id, 'type' => 'high_spending', 'severity' => 'warning',
            'title' => 'Real', 'description' => 'Real insight', 'is_read' => false,
        ])->save();

        $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'insight', 'action' => 'update',
            'entity_id' => $insight->id, 'client_updated_at' => now()->toIso8601String(),
            'payload' => ['is_read' => true, 'title' => 'Forged'],
        ]]);
        $insight->refresh();
        $this->assertTrue((bool) $insight->is_read);
        $this->assertSame('Real', $insight->title);

        $results = $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'insight', 'action' => 'create',
            'entity_id' => (string) Str::uuid(), 'client_updated_at' => now()->toIso8601String(),
            'payload' => [
                'type' => 'high_spending', 'severity' => 'warning',
                'title' => 'Forged', 'description' => 'Nope',
            ],
        ]]);
        $this->assertSame('validation_error', $results[0]['status'] ?? null);
        $this->assertSame(1, Insight::where('user_id', $this->user->id)->count());
    }

    public function test_sync_create_validation_rejects_invalid_money_payloads(): void
    {
        $now = now()->toIso8601String();
        $create = fn (string $entity, array $payload) => $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => $entity, 'action' => 'create',
            'entity_id' => (string) Str::uuid(), 'client_updated_at' => $now,
            'payload' => $payload,
        ]]);

        // Transaction: non-positive amount, and transfer without destination.
        $r = $create('transaction', [
            'account_id' => $this->account->id, 'type' => 'debit',
            'amount' => -5, 'transaction_date' => now()->toDateString(),
        ]);
        $this->assertSame('validation_error', $r[0]['status'] ?? null);

        $r = $create('transaction', [
            'account_id' => $this->account->id, 'type' => 'transfer',
            'amount' => 100, 'transaction_date' => now()->toDateString(),
        ]);
        $this->assertSame('validation_error', $r[0]['status'] ?? null);
        $this->assertEquals(10000.0, (float) $this->account->fresh()->balance);

        // Budget: malformed month and zero amount.
        $category = Category::create(['user_id' => $this->user->id, 'name' => 'Food', 'type' => 'expense']);
        $category->forceFill(['user_id' => $this->user->id])->save();
        $r = $create('budget', ['category_id' => $category->id, 'amount' => 1000, 'month' => '2026/01']);
        $this->assertSame('validation_error', $r[0]['status'] ?? null);
        $r = $create('budget', ['category_id' => $category->id, 'amount' => 0, 'month' => now()->format('Y-m')]);
        $this->assertSame('validation_error', $r[0]['status'] ?? null);

        // Recurring: unknown frequency and missing due date.
        $r = $create('recurring', [
            'name' => 'Hourly', 'type' => 'expense', 'amount' => 100,
            'frequency' => 'hourly', 'next_due_date' => now()->addDay()->toDateString(),
            'account_id' => $this->account->id,
        ]);
        $this->assertSame('validation_error', $r[0]['status'] ?? null);
        $r = $create('recurring', [
            'name' => 'No Date', 'type' => 'expense', 'amount' => 100,
            'frequency' => 'monthly', 'account_id' => $this->account->id,
        ]);
        $this->assertSame('validation_error', $r[0]['status'] ?? null);

        // Goal: target below minimum. Account: unknown type.
        $r = $create('goal', ['name' => 'Tiny', 'target_amount' => 0]);
        $this->assertSame('validation_error', $r[0]['status'] ?? null);
        $r = $create('account', ['name' => 'Odd', 'type' => 'spaceship', 'initial_balance' => 100]);
        $this->assertSame('validation_error', $r[0]['status'] ?? null);

        // Debt: current above total (existing guard) through sync as well.
        $r = $create('debt', [
            'name' => 'Over', 'type' => 'personal_loan',
            'total_amount' => 1000, 'current_balance' => 2000,
        ]);
        $this->assertSame('validation_error', $r[0]['status'] ?? null);
    }

    public function test_sync_update_validation_rejects_invalid_enums_and_strips_lending_status(): void
    {
        $r = $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'account', 'action' => 'update',
            'entity_id' => $this->account->id, 'client_updated_at' => now()->toIso8601String(),
            'payload' => ['type' => 'spaceship'],
        ]]);
        $this->assertSame('validation_error', $r[0]['status'] ?? null);
        $this->assertSame('bank', $this->account->fresh()->type);

        $lending = Lending::create([
            'user_id' => $this->user->id, 'borrower_name' => 'Status Guard',
            'principal_amount' => 1000, 'outstanding_balance' => 1000,
            'lent_on' => now()->toDateString(), 'status' => 'active',
        ]);
        $lending->forceFill(['user_id' => $this->user->id])->save();
        $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'lending', 'action' => 'update',
            'entity_id' => $lending->id, 'client_updated_at' => now()->toIso8601String(),
            'payload' => ['status' => 'written_off'],
        ]]);
        $this->assertSame('active', $lending->fresh()->status);
    }

    public function test_sync_legacy_recurring_and_account_types_are_normalized(): void
    {
        $now = now()->toIso8601String();

        $create = $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'recurring', 'action' => 'create',
            'entity_id' => (string) Str::uuid(), 'client_updated_at' => $now,
            'payload' => [
                'name' => 'Legacy Salary', 'type' => 'credit', 'amount' => 1000,
                'frequency' => 'monthly', 'next_due_date' => now()->addDays(5)->toDateString(),
                'account_id' => $this->account->id,
            ],
        ]]);
        $this->assertSame('success', $create[0]['status'] ?? null);
        $this->assertSame('income', RecurringTransaction::where('name', 'Legacy Salary')->value('type'));

        $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'account', 'action' => 'update',
            'entity_id' => $this->account->id, 'client_updated_at' => $now,
            'payload' => ['type' => 'savings'],
        ]]);
        $this->assertSame('bank', $this->account->fresh()->type);
    }

    public function test_sync_category_cannot_become_system_and_goal_delete_cleans_allocations(): void
    {
        $this->actingAs($this->user);
        $categoryId = (string) Str::uuid();
        $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'category', 'action' => 'create',
            'entity_id' => $categoryId, 'client_updated_at' => now()->toIso8601String(),
            'payload' => ['name' => 'Mine', 'type' => 'expense', 'is_system' => true],
        ]]);
        $this->assertFalse((bool) Category::findOrFail($categoryId)->is_system);

        $goal = Goal::create([
            'user_id' => $this->user->id, 'name' => 'To Delete',
            'target_amount' => 10000, 'current_amount' => 0, 'status' => 'active',
        ]);
        $goal->forceFill(['user_id' => $this->user->id])->save();
        app(GoalService::class)->addDeposit($goal, 1000, $this->account->id);
        $this->assertSame(1, Transaction::where('metadata->goal_id', $goal->id)->count());

        $this->syncBatch($this->user, [[
            'client_id' => (string) Str::uuid(), 'entity' => 'goal', 'action' => 'delete',
            'entity_id' => $goal->id, 'client_updated_at' => now()->toIso8601String(),
            'payload' => ['id' => $goal->id],
        ]]);
        $this->assertSoftDeleted('goals', ['id' => $goal->id]);
        $this->assertSame(0, Transaction::where('metadata->goal_id', $goal->id)->count());
    }
}
