<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Recurring\Jobs\ProcessRecurringTransactionsJob;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Notifications\StaleSubscriptionDigestNotification;
use App\Modules\Recurring\Services\RecurringTransactionService;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class RecurringTransactionsTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    private function createRecurring(array $attributes = []): RecurringTransaction
    {
        $userId = $attributes['user_id'] ?? $this->user->id;
        unset($attributes['user_id']);

        $item = new RecurringTransaction(array_merge([
            'type' => 'expense',
            'name' => 'Test Recurring',
            'amount' => 1000,
            'frequency' => 'monthly',
            'next_due_date' => now()->toDateString(),
            'status' => 'active',
        ], $attributes));
        $item->user_id = $userId;
        $item->save();

        return $item;
    }

    private function expenseCategory(string $name = 'Streaming'): Category
    {
        return Category::create([
            'user_id' => $this->user->id,
            'name' => $name,
            'type' => 'expense',
        ]);
    }

    private function incomeCategory(string $name = 'Salary'): Category
    {
        return Category::create([
            'user_id' => $this->user->id,
            'name' => $name,
            'type' => 'income',
        ]);
    }

    public function test_user_can_view_recurring_index_page(): void
    {
        $this->createRecurring([
            'category_id' => $this->expenseCategory()->id,
            'name' => 'Netflix Premium',
            'amount' => 1500,
            'next_due_date' => now()->addDays(5)->toDateString(),
        ]);

        $response = $this->actingAs($this->user)->get(route('recurring.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Recurring/Index')
            ->has('recurringTransactions', 1)
            ->has('summary')
            ->has('audit')
            ->has('accounts')
            ->has('categories')
        );
    }

    public function test_user_can_create_recurring_expense(): void
    {
        $category = $this->expenseCategory('Utilities');

        $payload = [
            'type' => 'expense',
            'name' => 'Fiber Internet',
            'description' => '100 Mbps home connection',
            'amount' => 2000,
            'category_id' => $category->id,
            'frequency' => 'monthly',
            'next_due_date' => now()->addDays(10)->toDateString(),
            'reminder_days' => 5,
        ];

        $response = $this->actingAs($this->user)->post(route('recurring.store'), $payload);

        $response->assertRedirect();
        $this->assertDatabaseHas('recurring_transactions', [
            'user_id' => $this->user->id,
            'type' => 'expense',
            'name' => 'Fiber Internet',
            'amount' => 2000,
            'category_id' => $category->id,
        ]);
    }

    public function test_user_can_create_recurring_income(): void
    {
        $category = $this->incomeCategory('Client Retainer');

        $payload = [
            'type' => 'income',
            'name' => 'Design Consultancy Retainer',
            'amount' => 45000,
            'category_id' => $category->id,
            'frequency' => 'monthly',
            'next_due_date' => now()->addDays(15)->toDateString(),
        ];

        $response = $this->actingAs($this->user)->post(route('recurring.store'), $payload);

        $response->assertRedirect();
        $this->assertDatabaseHas('recurring_transactions', [
            'user_id' => $this->user->id,
            'type' => 'income',
            'name' => 'Design Consultancy Retainer',
            'amount' => 45000,
            'category_id' => $category->id,
        ]);
    }

    public function test_user_can_create_recurring_transfer(): void
    {
        $fromAccount = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Current Account',
            'type' => 'bank',
            'balance' => 50000,
        ]);

        $toAccount = Account::create([
            'user_id' => $this->user->id,
            'name' => 'DPS Account',
            'type' => 'bank',
            'balance' => 20000,
        ]);

        $payload = [
            'type' => 'transfer',
            'name' => 'Monthly DPS Savings',
            'amount' => 10000,
            'account_id' => $fromAccount->id,
            'to_account_id' => $toAccount->id,
            'frequency' => 'monthly',
            'next_due_date' => now()->addDays(8)->toDateString(),
            'total_cycles' => 24,
        ];

        $response = $this->actingAs($this->user)->post(route('recurring.store'), $payload);

        $response->assertRedirect();
        $this->assertDatabaseHas('recurring_transactions', [
            'user_id' => $this->user->id,
            'type' => 'transfer',
            'name' => 'Monthly DPS Savings',
            'amount' => 10000,
            'account_id' => $fromAccount->id,
            'to_account_id' => $toAccount->id,
            'total_cycles' => 24,
        ]);
    }

    public function test_create_rejects_other_users_account(): void
    {
        $otherUser = User::factory()->create();
        $otherAccount = Account::create([
            'user_id' => $otherUser->id,
            'name' => 'Other Bank',
            'type' => 'bank',
            'balance' => 10000,
        ]);

        $response = $this->actingAs($this->user)->post(route('recurring.store'), [
            'type' => 'expense',
            'name' => 'Sneaky Recurring',
            'amount' => 1000,
            'frequency' => 'monthly',
            'next_due_date' => now()->addDays(5)->toDateString(),
            'account_id' => $otherAccount->id,
        ]);

        $response->assertSessionHasErrors('account_id');
        $this->assertDatabaseMissing('recurring_transactions', ['name' => 'Sneaky Recurring']);
    }

    public function test_create_rejects_other_users_category(): void
    {
        $otherUser = User::factory()->create();
        $otherCategory = Category::create([
            'user_id' => $otherUser->id,
            'name' => 'Secret Category',
            'type' => 'expense',
        ]);

        $response = $this->actingAs($this->user)->post(route('recurring.store'), [
            'type' => 'expense',
            'name' => 'Sneaky Category',
            'amount' => 1000,
            'category_id' => $otherCategory->id,
            'frequency' => 'monthly',
            'next_due_date' => now()->addDays(5)->toDateString(),
        ]);

        $response->assertSessionHasErrors('category_id');
        $this->assertDatabaseMissing('recurring_transactions', ['name' => 'Sneaky Category']);
    }

    public function test_user_can_update_recurring_transaction(): void
    {
        $item = $this->createRecurring([
            'name' => 'Cloud Hosting',
            'amount' => 3000,
            'next_due_date' => now()->addDays(12)->toDateString(),
        ]);

        $response = $this->actingAs($this->user)->put(route('recurring.update', $item->id), [
            'name' => 'Cloud Hosting Pro',
            'amount' => 4500,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('recurring_transactions', [
            'id' => $item->id,
            'name' => 'Cloud Hosting Pro',
            'amount' => 4500,
        ]);
    }

    public function test_user_cannot_touch_other_users_recurring_transaction(): void
    {
        $otherUser = User::factory()->create();
        $item = $this->createRecurring([
            'user_id' => $otherUser->id,
            'name' => 'Secret Sub',
            'amount' => 999,
            'next_due_date' => now()->addDays(5)->toDateString(),
        ]);

        $this->actingAs($this->user)->put(route('recurring.update', $item->id), ['name' => 'Hijacked'])
            ->assertNotFound();
        $this->actingAs($this->user)->delete(route('recurring.destroy', $item->id))
            ->assertNotFound();
        $this->actingAs($this->user)->post(route('recurring.settle', $item->id))
            ->assertNotFound();
        $this->actingAs($this->user)->patch(route('recurring.toggle-status', $item->id))
            ->assertNotFound();

        $this->assertDatabaseHas('recurring_transactions', [
            'id' => $item->id,
            'name' => 'Secret Sub',
        ]);
    }

    public function test_user_can_delete_recurring_transaction(): void
    {
        $item = $this->createRecurring([
            'name' => 'Magazine',
            'amount' => 500,
            'next_due_date' => now()->addDays(3)->toDateString(),
        ]);

        $response = $this->actingAs($this->user)->delete(route('recurring.destroy', $item->id));

        $response->assertRedirect();
        $this->assertSoftDeleted('recurring_transactions', ['id' => $item->id]);
    }

    public function test_settle_recurring_expense_debits_account(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Checking Bank',
            'type' => 'bank',
            'balance' => 50000,
        ]);

        $category = $this->expenseCategory('Gym');

        $item = $this->createRecurring([
            'account_id' => $account->id,
            'category_id' => $category->id,
            'name' => 'Gym Membership',
            'amount' => 2000,
            'next_due_date' => '2026-09-01',
            'auto_record' => true,
        ]);

        $response = $this->actingAs($this->user)->post(route('recurring.settle', $item->id), [
            'settle_date' => '2026-09-01',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'category_id' => $category->id,
            'type' => 'debit',
            'amount' => 2000,
            'is_recurring' => true,
            'payee' => 'Gym Membership',
        ]);

        $account->refresh();
        $this->assertEquals(48000, $account->balance);
        $item->refresh();
        $this->assertEquals('2026-10-01', $item->next_due_date->toDateString());
    }

    public function test_settle_recurring_income_credits_account(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Deposit Account',
            'type' => 'bank',
            'balance' => 15000,
        ]);

        $category = $this->incomeCategory('Consulting');

        $item = $this->createRecurring([
            'type' => 'income',
            'account_id' => $account->id,
            'category_id' => $category->id,
            'name' => 'Consulting Retainer',
            'amount' => 30000,
            'next_due_date' => '2026-09-05',
            'auto_record' => true,
        ]);

        $response = $this->actingAs($this->user)->post(route('recurring.settle', $item->id), [
            'settle_date' => '2026-09-05',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'category_id' => $category->id,
            'type' => 'credit',
            'amount' => 30000,
            'is_recurring' => true,
            'payee' => 'Consulting Retainer',
        ]);

        $account->refresh();
        $this->assertEquals(45000, $account->balance);
    }

    public function test_settle_recurring_transfer_moves_funds_between_accounts(): void
    {
        $fromAccount = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Checking',
            'type' => 'bank',
            'balance' => 40000,
        ]);

        $toAccount = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Savings Reserve',
            'type' => 'bank',
            'balance' => 10000,
        ]);

        $item = $this->createRecurring([
            'type' => 'transfer',
            'account_id' => $fromAccount->id,
            'to_account_id' => $toAccount->id,
            'name' => 'Auto Savings Allocation',
            'amount' => 5000,
            'next_due_date' => '2026-09-10',
            'auto_record' => true,
        ]);

        $response = $this->actingAs($this->user)->post(route('recurring.settle', $item->id), [
            'settle_date' => '2026-09-10',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $fromAccount->id,
            'to_account_id' => $toAccount->id,
            'type' => 'transfer',
            'amount' => 5000,
            'is_recurring' => true,
        ]);

        $fromAccount->refresh();
        $toAccount->refresh();
        $this->assertEquals(35000, $fromAccount->balance);
        $this->assertEquals(15000, $toAccount->balance);
    }

    public function test_settle_is_idempotent_per_date(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Daily Pass Account',
            'type' => 'bank',
            'balance' => 10000,
        ]);

        $item = $this->createRecurring([
            'account_id' => $account->id,
            'name' => 'Daily Commute Pass',
            'amount' => 200,
            'frequency' => 'daily',
            'next_due_date' => now()->toDateString(),
            'auto_record' => true,
        ]);

        $this->actingAs($this->user)->post(route('recurring.settle', $item->id), [
            'settle_date' => now()->toDateString(),
        ])->assertRedirect();

        // Second settle on same date must be rejected
        $this->actingAs($this->user)->post(route('recurring.settle', $item->id), [
            'settle_date' => now()->toDateString(),
        ])->assertStatus(422);

        $this->assertEquals(1, Transaction::where('payee', 'Daily Commute Pass')->count());
    }

    public function test_finite_cycles_complete_when_target_reached(): void
    {
        $item = $this->createRecurring([
            'name' => '6 Month Loan EMI',
            'amount' => 5000,
            'next_due_date' => '2026-09-01',
            'total_cycles' => 1,
            'cycles_completed' => 0,
        ]);

        $this->actingAs($this->user)->post(route('recurring.settle', $item->id), [
            'settle_date' => '2026-09-01',
            'record_transaction' => false,
        ])->assertRedirect();

        $item->refresh();
        $this->assertEquals(1, $item->cycles_completed);
        $this->assertEquals('completed', $item->status);
    }

    public function test_user_can_toggle_recurring_status(): void
    {
        $item = $this->createRecurring([
            'name' => 'Spotify Family',
            'amount' => 300,
            'next_due_date' => now()->addDays(5)->toDateString(),
        ]);

        $this->actingAs($this->user)->patch(route('recurring.toggle-status', $item->id))->assertRedirect();
        $this->assertEquals('paused', $item->fresh()->status);

        $this->actingAs($this->user)->patch(route('recurring.toggle-status', $item->id))->assertRedirect();
        $this->assertEquals('active', $item->fresh()->status);
    }

    public function test_completed_recurring_cannot_be_toggled(): void
    {
        $item = new RecurringTransaction([
            'name' => 'Done',
            'type' => 'expense',
            'amount' => 10,
            'frequency' => 'monthly',
            'next_due_date' => now()->toDateString(),
            'status' => 'completed',
        ]);
        $item->user_id = $this->user->id;
        $item->save();

        $this->actingAs($this->user)->patch(route('recurring.toggle-status', $item->id))->assertStatus(422);
        $this->assertEquals('completed', $item->fresh()->status);
    }

    public function test_job_processes_auto_record_for_expenses_incomes_and_transfers(): void
    {
        $bank = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Operating Bank',
            'type' => 'bank',
            'balance' => 100000,
        ]);

        $savings = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Emergency Reserve',
            'type' => 'bank',
            'balance' => 20000,
        ]);

        // Due expense
        $this->createRecurring([
            'type' => 'expense',
            'account_id' => $bank->id,
            'name' => 'Auto Internet',
            'amount' => 2000,
            'next_due_date' => now()->subDay()->toDateString(),
            'auto_record' => true,
        ]);

        // Due income
        $this->createRecurring([
            'type' => 'income',
            'account_id' => $bank->id,
            'name' => 'Auto Salary',
            'amount' => 50000,
            'next_due_date' => now()->toDateString(),
            'auto_record' => true,
        ]);

        // Due transfer
        $this->createRecurring([
            'type' => 'transfer',
            'account_id' => $bank->id,
            'to_account_id' => $savings->id,
            'name' => 'Auto Transfer to Savings',
            'amount' => 10000,
            'next_due_date' => now()->toDateString(),
            'auto_record' => true,
        ]);

        $service = app(RecurringTransactionService::class);
        $job = new ProcessRecurringTransactionsJob;
        $job->handle($service);

        // Bank balance: 100,000 - 2,000 (expense) + 50,000 (income) - 10,000 (transfer out) = 138,000
        $bank->refresh();
        $savings->refresh();

        $this->assertEquals(138000, $bank->balance);
        $this->assertEquals(30000, $savings->balance);
        $this->assertEquals(3, Transaction::where('is_recurring', true)->count());
    }

    public function test_user_can_view_settlement_history_for_recurring_schedule(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Checking Account',
            'type' => 'bank',
            'balance' => 50000,
            'currency' => 'BDT',
        ]);

        $recurring = $this->createRecurring([
            'account_id' => $account->id,
            'name' => 'Internet Bill',
            'amount' => 1500,
            'frequency' => 'monthly',
        ]);

        // Settle the commitment
        $this->actingAs($this->user)->post(route('recurring.settle', $recurring->id), [
            'settle_date' => '2026-09-05',
            'account_id' => $account->id,
            'record_transaction' => true,
        ]);

        // Fetch settlement history
        $response = $this->actingAs($this->user)->getJson(route('recurring.history', $recurring->id));

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'schedule' => [
                'id',
                'name',
                'type',
                'amount',
                'frequency',
                'cycles_completed',
                'total_cycles',
                'last_paid_date',
                'next_due_date',
                'status',
            ],
            'transactions' => [
                '*' => [
                    'id',
                    'type',
                    'amount',
                    'transaction_date',
                    'reference',
                ],
            ],
        ]);

        $this->assertCount(1, $response->json('transactions'));
        $this->assertEquals(1, $response->json('schedule.cycles_completed'));
        $this->assertEquals('2026-09-05', $response->json('schedule.last_paid_date'));
        $this->assertEquals(1500, (float) $response->json('transactions.0.amount'));

        // Also test API v1 history endpoint
        $apiResponse = $this->actingAs($this->user)->getJson(route('api.v1.recurring.history', $recurring->id));
        $apiResponse->assertStatus(200);
        $apiResponse->assertJsonPath('success', true);
        $apiResponse->assertJsonPath('data.schedule.id', $recurring->id);
        $this->assertCount(1, $apiResponse->json('data.transactions'));
    }

    public function test_user_cannot_view_other_users_settlement_history(): void
    {
        $otherUser = User::factory()->create();
        $otherRecurring = $this->createRecurring([
            'user_id' => $otherUser->id,
            'name' => 'Other Person Rent',
            'amount' => 25000,
        ]);

        $response = $this->actingAs($this->user)->getJson(route('recurring.history', $otherRecurring->id));
        $response->assertStatus(404);
    }

    public function test_advance_next_due_date_preserves_end_of_month_billing_day(): void
    {
        $item = $this->createRecurring([
            'next_due_date' => '2026-01-31',
            'billing_day' => 31,
            'frequency' => 'monthly',
        ]);

        // Advance 1: Jan 31 -> Feb 28
        $item->advanceNextDueDate();
        $this->assertEquals('2026-02-28', $item->next_due_date->toDateString());

        // Advance 2: Feb 28 -> Mar 31 (preserves 31st billing day!)
        $item->advanceNextDueDate();
        $this->assertEquals('2026-03-31', $item->next_due_date->toDateString());
    }

    public function test_process_job_pauses_schedule_after_consecutive_failures(): void
    {
        $service = app(RecurringTransactionService::class);
        $job = new ProcessRecurringTransactionsJob;

        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Main Account',
            'type' => 'bank',
            'balance' => 1000,
        ]);

        // Transfer with same source and destination account triggers 422 settlement exception
        $item = $this->createRecurring([
            'type' => 'transfer',
            'account_id' => $account->id,
            'to_account_id' => $account->id,
            'name' => 'Failing Transfer',
            'amount' => 1000,
            'next_due_date' => now()->subDay()->toDateString(),
            'auto_record' => true,
        ]);

        // 1st run
        $job->handle($service);
        $item->refresh();
        $this->assertEquals('active', $item->status);
        $this->assertEquals(1, $item->metadata['auto_record_failures'] ?? 0);

        // 2nd run
        $job->handle($service);
        $item->refresh();
        $this->assertEquals('active', $item->status);
        $this->assertEquals(2, $item->metadata['auto_record_failures'] ?? 0);

        // 3rd run -> threshold reached -> status paused!
        $job->handle($service);
        $item->refresh();
        $this->assertEquals('paused', $item->status);
        $this->assertEquals(3, $item->metadata['auto_record_failures'] ?? 0);
    }

    public function test_full_uuid_reference_key_settlement(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Main Account',
            'type' => 'bank',
            'balance' => 50000,
        ]);

        $item = $this->createRecurring([
            'account_id' => $account->id,
            'name' => 'SaaS Subscription',
            'amount' => 500,
            'next_due_date' => '2026-09-01',
        ]);

        $this->actingAs($this->user)->post(route('recurring.settle', $item->id), [
            'settle_date' => '2026-09-01',
        ])->assertRedirect();

        $expectedRef = "REC-{$item->id}-2026-09-01";
        $this->assertDatabaseHas('transactions', [
            'reference' => $expectedRef,
        ]);
    }

    public function test_audit_calculates_annual_and_monthly_burn_for_active_expenses(): void
    {
        // Monthly expense: 1,000 -> 12,000/yr
        $this->createRecurring([
            'type' => 'expense',
            'name' => 'Monthly SaaS',
            'amount' => 1000,
            'frequency' => 'monthly',
            'status' => 'active',
        ]);

        // Yearly expense: 6,000 -> 500/mo, 6,000/yr
        $this->createRecurring([
            'type' => 'expense',
            'name' => 'Annual Domain',
            'amount' => 6000,
            'frequency' => 'yearly',
            'status' => 'active',
        ]);

        // Income should be ignored by audit
        $this->createRecurring([
            'type' => 'income',
            'name' => 'Client Retainer',
            'amount' => 25000,
            'frequency' => 'monthly',
            'status' => 'active',
        ]);

        // Paused expense should be ignored by audit
        $this->createRecurring([
            'type' => 'expense',
            'name' => 'Paused Gym',
            'amount' => 2000,
            'frequency' => 'monthly',
            'status' => 'paused',
        ]);

        $service = app(RecurringTransactionService::class);
        $this->actingAs($this->user);
        $audit = $service->getAudit();

        $this->assertSame(2, $audit['subscription_count']);
        $this->assertEquals(1500.00, $audit['monthly_burn']);
        $this->assertEquals(18000.00, $audit['annual_burn']);
        $this->assertSame(0, $audit['stale_count']);
    }

    public function test_audit_flags_stale_subscriptions_past_inactivity_threshold(): void
    {
        // 1. Fresh subscription created today, no payment -> NOT stale (within 60d grace period)
        $this->createRecurring([
            'type' => 'expense',
            'name' => 'Brand New Sub',
            'amount' => 500,
            'frequency' => 'monthly',
            'last_paid_date' => null,
            'status' => 'active',
        ]);

        // 2. Old subscription (>60 days old) with NO payments ever -> STALE
        $oldUnpaid = $this->createRecurring([
            'type' => 'expense',
            'name' => 'Forgotten Sub',
            'amount' => 300,
            'frequency' => 'monthly',
            'last_paid_date' => null,
            'status' => 'active',
        ]);
        $oldUnpaid->created_at = now()->subDays(75);
        $oldUnpaid->saveQuietly();

        // 3. Subscription paid 100 days ago (>90d ago) -> STALE
        $this->createRecurring([
            'type' => 'expense',
            'name' => 'Dormant Sub',
            'amount' => 800,
            'frequency' => 'monthly',
            'last_paid_date' => now()->subDays(100)->toDateString(),
            'status' => 'active',
        ]);

        // 4. Subscription paid 20 days ago -> ACTIVE / NOT STALE
        $this->createRecurring([
            'type' => 'expense',
            'name' => 'Active Sub',
            'amount' => 1200,
            'frequency' => 'monthly',
            'last_paid_date' => now()->subDays(20)->toDateString(),
            'status' => 'active',
        ]);

        $service = app(RecurringTransactionService::class);
        $this->actingAs($this->user);
        $audit = $service->getAudit();

        $this->assertSame(4, $audit['subscription_count']);
        $this->assertSame(2, $audit['stale_count']);

        $subs = collect($audit['subscriptions'])->keyBy('name');
        $this->assertFalse($subs['Brand New Sub']['stale']);
        $this->assertTrue($subs['Forgotten Sub']['stale']);
        $this->assertTrue($subs['Dormant Sub']['stale']);
        $this->assertFalse($subs['Active Sub']['stale']);
    }

    public function test_audit_flags_top_three_spenders_and_orders_descending(): void
    {
        $this->createRecurring(['name' => 'Cheap Sub', 'amount' => 100, 'frequency' => 'monthly']); // 1,200/yr
        $this->createRecurring(['name' => 'Big Sub 1', 'amount' => 5000, 'frequency' => 'monthly']); // 60,000/yr
        $this->createRecurring(['name' => 'Big Sub 2', 'amount' => 3000, 'frequency' => 'monthly']); // 36,000/yr
        $this->createRecurring(['name' => 'Big Sub 3', 'amount' => 2000, 'frequency' => 'monthly']); // 24,000/yr
        $this->createRecurring(['name' => 'Mid Sub', 'amount' => 500, 'frequency' => 'monthly']); // 6,000/yr

        $service = app(RecurringTransactionService::class);
        $this->actingAs($this->user);
        $audit = $service->getAudit();

        $subs = $audit['subscriptions'];
        $this->assertCount(5, $subs);

        // Assert sorted descending by yearly amount
        $this->assertSame('Big Sub 1', $subs[0]['name']);
        $this->assertSame('Big Sub 2', $subs[1]['name']);
        $this->assertSame('Big Sub 3', $subs[2]['name']);
        $this->assertSame('Mid Sub', $subs[3]['name']);
        $this->assertSame('Cheap Sub', $subs[4]['name']);

        // Assert top 3 are flagged
        $this->assertTrue($subs[0]['top_spend']);
        $this->assertTrue($subs[1]['top_spend']);
        $this->assertTrue($subs[2]['top_spend']);
        $this->assertFalse($subs[3]['top_spend']);
        $this->assertFalse($subs[4]['top_spend']);
    }

    public function test_audit_aggregates_recent_90d_settlement_transactions(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Checking',
            'type' => 'bank',
            'balance' => 10000,
        ]);

        $sub = $this->createRecurring([
            'account_id' => $account->id,
            'name' => 'Hosting Service',
            'amount' => 2000,
            'frequency' => 'monthly',
        ]);

        // Recent transaction linked via reference
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'type' => 'debit',
            'amount' => 2000,
            'transaction_date' => now()->subDays(15)->toDateString(),
            'reference' => "REC-{$sub->id}-2026-09-01",
            'description' => 'Hosting bill',
        ]);

        // Recent transaction linked via metadata
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'type' => 'debit',
            'amount' => 2000,
            'transaction_date' => now()->subDays(45)->toDateString(),
            'reference' => 'MANUAL-REF-99',
            'metadata' => ['recurring_transaction_id' => $sub->id],
            'description' => 'Hosting bill manual',
        ]);

        // Older transaction (>90 days ago) - should not count in 90d totals
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $account->id,
            'type' => 'debit',
            'amount' => 2000,
            'transaction_date' => now()->subDays(110)->toDateString(),
            'reference' => "REC-{$sub->id}-2026-05-01",
            'description' => 'Old hosting bill',
        ]);

        $service = app(RecurringTransactionService::class);
        $this->actingAs($this->user);
        $audit = $service->getAudit();

        $this->assertEquals(4000.00, $audit['paid_last_90d']);
        $subItem = $audit['subscriptions'][0];
        $this->assertSame(2, $subItem['settlements_90d']);
        $this->assertEquals(4000.00, $subItem['paid_90d']);
    }

    public function test_user_can_batch_pause_all_stale_subscriptions(): void
    {
        // 1. Stale: paid >90d ago
        $stale1 = $this->createRecurring([
            'name' => 'Old Gym Sub',
            'amount' => 1500,
            'status' => 'active',
            'last_paid_date' => now()->subDays(100)->toDateString(),
        ]);

        // 2. Stale: never paid, created >60d ago
        $stale2 = $this->createRecurring([
            'name' => 'Unused Streaming',
            'amount' => 800,
            'status' => 'active',
            'last_paid_date' => null,
        ]);
        $stale2->created_at = now()->subDays(70);
        $stale2->saveQuietly();

        // 3. Healthy active: paid recently
        $healthy = $this->createRecurring([
            'name' => 'Active Fiber',
            'amount' => 2000,
            'status' => 'active',
            'last_paid_date' => now()->subDays(10)->toDateString(),
        ]);

        // Web route test
        $response = $this->actingAs($this->user)
            ->post(route('recurring.audit.pause-stale'));

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertSame('paused', $stale1->fresh()->status);
        $this->assertSame('paused', $stale2->fresh()->status);
        $this->assertSame('active', $healthy->fresh()->status);
    }

    public function test_send_stale_subscription_digest_dispatches_notification_and_throttles(): void
    {
        Notification::fake();

        // Create stale subscription
        $stale = $this->createRecurring([
            'name' => 'Forgotten Hosting',
            'amount' => 1200,
            'status' => 'active',
            'last_paid_date' => now()->subDays(95)->toDateString(),
        ]);

        $service = app(RecurringTransactionService::class);

        // First call sends notification
        $sent = $service->sendStaleSubscriptionDigest($this->user);
        $this->assertTrue($sent);

        Notification::assertSentTo(
            $this->user,
            StaleSubscriptionDigestNotification::class,
            function (StaleSubscriptionDigestNotification $notification) {
                return count($notification->staleSubscriptions) === 1
                    && $notification->staleSubscriptions[0]['name'] === 'Forgotten Hosting'
                    && $notification->totalAnnualBurn == 14400.00;
            }
        );

        // Immediate second call should be throttled (returns false)
        $this->assertFalse($service->sendStaleSubscriptionDigest($this->user));

        // Forced call bypasses throttle
        $this->assertTrue($service->sendStaleSubscriptionDigest($this->user, true));
    }

    public function test_artisan_command_sends_stale_subscription_digest(): void
    {
        Notification::fake();

        $this->createRecurring([
            'name' => 'Dormant SaaS',
            'amount' => 500,
            'status' => 'active',
            'last_paid_date' => now()->subDays(100)->toDateString(),
        ]);

        $this->artisan('recurring:stale-audit-digest', [
            '--user' => $this->user->id,
            '--force' => true,
        ])->assertExitCode(0);

        Notification::assertSentTo($this->user, StaleSubscriptionDigestNotification::class);
    }
}
