<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Billing\Models\Subscription;
use App\Modules\Billing\Models\SubscriptionPlan;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TransactionsTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    private Account $account;

    private Category $category;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();

        $this->account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Main Checking',
            'type' => 'bank',
            'balance' => 50000,
            'initial_balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        $this->category = Category::create([
            'user_id' => $this->user->id,
            'name' => 'Groceries',
            'type' => 'expense',
        ]);
    }

    public function test_user_can_view_transactions_index(): void
    {
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 1500,
            'description' => 'Supermarket Groceries',
            'transaction_date' => now()->toDateString(),
        ]);

        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'credit',
            'amount' => 20000,
            'description' => 'Freelance Payment',
            'transaction_date' => now()->toDateString(),
        ]);

        $response = $this->actingAs($this->user)->get(route('transactions.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Transactions/Index')
            ->has('transactions.data', 2)
            ->has('summary')
            ->has('accounts')
            ->has('categories')
            ->has('receiptUploadsEnabled')
        );
    }

    public function test_transaction_summary_computes_inflow_outflow_net_and_counts(): void
    {
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'credit',
            'amount' => 5000,
            'description' => 'Salary Bonus',
            'transaction_date' => now()->toDateString(),
            'is_recurring' => false,
        ]);

        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 1200,
            'description' => 'Internet Bill',
            'transaction_date' => now()->toDateString(),
            'is_recurring' => true,
        ]);

        $response = $this->actingAs($this->user)->get(route('transactions.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Transactions/Index')
            ->where('summary.inflow', 5000)
            ->where('summary.outflow', 1200)
            ->where('summary.net', 3800)
            ->where('summary.counts.all', 2)
            ->where('summary.counts.credit', 1)
            ->where('summary.counts.debit', 1)
            ->where('summary.counts.recurring', 1)
        );
    }

    public function test_user_can_filter_transactions_by_type_and_recurring(): void
    {
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 500,
            'description' => 'Coffee',
            'transaction_date' => now()->toDateString(),
            'is_recurring' => false,
        ]);

        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 1500,
            'description' => 'Gym Membership',
            'transaction_date' => now()->toDateString(),
            'is_recurring' => true,
        ]);

        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'credit',
            'amount' => 10000,
            'description' => 'Client Retainer',
            'transaction_date' => now()->toDateString(),
            'is_recurring' => false,
        ]);

        // Filter by debit
        $debitResponse = $this->actingAs($this->user)->get(route('transactions.index', ['type' => 'debit']));
        $debitResponse->assertInertia(fn ($page) => $page
            ->has('transactions.data', 2)
        );

        // Filter by recurring
        $recurringResponse = $this->actingAs($this->user)->get(route('transactions.index', ['is_recurring' => '1']));
        $recurringResponse->assertInertia(fn ($page) => $page
            ->has('transactions.data', 1)
            ->where('transactions.data.0.description', 'Gym Membership')
        );
    }

    public function test_user_can_record_transaction_and_decrement_balance(): void
    {
        $initialBalance = $this->account->balance;

        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 3500,
            'description' => 'Weekly Grocery Shopping',
            'transaction_date' => now()->toDateString(),
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'amount' => 3500,
            'type' => 'debit',
            'description' => 'Weekly Grocery Shopping',
        ]);

        $this->assertEquals($initialBalance - 3500, $this->account->fresh()->balance);
    }

    public function test_user_cannot_access_or_delete_other_users_transaction(): void
    {
        $otherUser = User::factory()->create();
        $otherAccount = Account::create([
            'user_id' => $otherUser->id,
            'name' => 'Other Account',
            'type' => 'bank',
            'balance' => 10000,
            'initial_balance' => 10000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        $otherTx = Transaction::create([
            'user_id' => $otherUser->id,
            'account_id' => $otherAccount->id,
            'type' => 'debit',
            'amount' => 2000,
            'description' => 'Confidential Expense',
            'transaction_date' => now()->toDateString(),
        ]);

        $deleteResponse = $this->actingAs($this->user)->delete(route('transactions.destroy', $otherTx->id));
        $deleteResponse->assertStatus(404);

        $updateResponse = $this->actingAs($this->user)->put(route('transactions.update', $otherTx->id), [
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 10,
            'transaction_date' => now()->toDateString(),
        ]);
        $updateResponse->assertStatus(404);
    }

    public function test_user_can_create_transfer_between_accounts_without_payee_or_category(): void
    {
        $destinationAccount = Account::create([
            'user_id' => $this->user->id,
            'name' => 'bKash Wallet',
            'type' => 'wallet',
            'balance' => 10000,
            'initial_balance' => 10000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        $fromInitial = $this->account->balance;
        $toInitial = $destinationAccount->balance;

        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $this->account->id,
            'to_account_id' => $destinationAccount->id,
            'type' => 'transfer',
            'amount' => 5000,
            'description' => 'Wallet Cash-in',
            'reference' => 'TRX-77492',
            'transaction_date' => now()->toDateString(),
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'to_account_id' => $destinationAccount->id,
            'category_id' => null,
            'payee' => null,
            'type' => 'transfer',
            'amount' => 5000,
            'reference' => 'TRX-77492',
        ]);

        $this->assertEquals($fromInitial - 5000, $this->account->fresh()->balance);
        $this->assertEquals($toInitial + 5000, $destinationAccount->fresh()->balance);
    }

    public function test_user_can_create_income_transaction_with_payer(): void
    {
        $incomeCategory = Category::create([
            'user_id' => $this->user->id,
            'name' => 'Freelance',
            'type' => 'income',
        ]);

        $initialBalance = $this->account->balance;

        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $this->account->id,
            'category_id' => $incomeCategory->id,
            'type' => 'credit',
            'amount' => 25000,
            'payee' => 'Acme Corporation Ltd.',
            'description' => 'Web App Development Milestone',
            'transaction_date' => now()->toDateString(),
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $incomeCategory->id,
            'payee' => 'Acme Corporation Ltd.',
            'type' => 'credit',
            'amount' => 25000,
        ]);

        $this->assertEquals($initialBalance + 25000, $this->account->fresh()->balance);
    }

    public function test_scope_for_account_includes_inbound_transfers(): void
    {
        $secondAccount = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Savings Account',
            'type' => 'bank',
            'balance' => 10000,
            'initial_balance' => 10000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        // Transfer from $this->account to $secondAccount
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'to_account_id' => $secondAccount->id,
            'type' => 'transfer',
            'amount' => 3000,
            'description' => 'Transfer to Savings',
            'transaction_date' => now()->toDateString(),
        ]);

        $resultsForSecond = Transaction::forAccount($secondAccount->id)->get();

        $this->assertCount(1, $resultsForSecond);
        $this->assertEquals(3000, $resultsForSecond->first()->amount);
    }

    public function test_user_can_create_transaction_with_tags(): void
    {
        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 2500,
            'description' => 'Eid shopping',
            'transaction_date' => now()->toDateString(),
            'tags' => ['eid', 'family'],
        ]);

        $response->assertRedirect();

        $tx = Transaction::where('user_id', $this->user->id)->firstOrFail();
        $this->assertEquals(['eid', 'family'], $tx->tags);
    }

    public function test_transaction_index_filters_by_tag(): void
    {
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 1500,
            'description' => 'Eid gifts',
            'transaction_date' => now()->toDateString(),
            'tags' => ['eid'],
        ]);

        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 500,
            'description' => 'Office lunch',
            'transaction_date' => now()->toDateString(),
            'tags' => ['office'],
        ]);

        $response = $this->actingAs($this->user)->get(route('transactions.index', ['tag' => 'eid']));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Transactions/Index')
            ->has('transactions.data', 1)
            ->where('transactions.data.0.description', 'Eid gifts')
            ->has('allTags')
        );
    }

    public function test_transaction_index_exposes_all_user_tags(): void
    {
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 1500,
            'description' => 'Tagged one',
            'transaction_date' => now()->toDateString(),
            'tags' => ['eid', 'family'],
        ]);

        $response = $this->actingAs($this->user)->get(route('transactions.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->where('allTags', ['eid', 'family'])
        );
    }

    public function test_multi_tag_filter_returns_intersection(): void
    {
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 1500,
            'description' => 'Both tags',
            'transaction_date' => now()->toDateString(),
            'tags' => ['eid', 'family'],
        ]);

        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 500,
            'description' => 'One tag only',
            'transaction_date' => now()->toDateString(),
            'tags' => ['eid'],
        ]);

        $response = $this->actingAs($this->user)
            ->get(route('transactions.index', ['tags' => ['eid', 'family']]));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Transactions/Index')
            ->has('transactions.data', 1)
            ->where('transactions.data.0.description', 'Both tags')
        );
    }

    public function test_tags_are_normalized_on_store(): void
    {
        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 1000,
            'description' => 'Case variance',
            'transaction_date' => now()->toDateString(),
            'tags' => ['EID', ' eid ', 'family', 'family'],
        ]);

        $response->assertRedirect();

        $tx = Transaction::where('user_id', $this->user->id)->firstOrFail();
        $this->assertEquals(['eid', 'family'], $tx->tags);
    }

    public function test_summary_respects_tag_filter(): void
    {
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 1500,
            'description' => 'Tagged spend',
            'transaction_date' => now()->toDateString(),
            'tags' => ['eid'],
        ]);

        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 500,
            'description' => 'Untagged spend',
            'transaction_date' => now()->toDateString(),
            'tags' => ['office'],
        ]);

        $response = $this->actingAs($this->user)
            ->get(route('transactions.index', ['tag' => 'eid']));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->where('summary.total_count', 1)
            ->where('summary.outflow', 1500)
        );
    }

    public function test_all_tags_are_scoped_to_user(): void
    {
        $other = User::factory()->create();

        Transaction::create([
            'user_id' => $other->id,
            'account_id' => Account::create([
                'user_id' => $other->id,
                'name' => 'Other',
                'type' => 'bank',
                'balance' => 1000,
                'initial_balance' => 1000,
                'currency' => 'BDT',
                'is_active' => true,
                'include_in_net_worth' => true,
            ])->id,
            'category_id' => Category::create([
                'user_id' => $other->id,
                'name' => 'Other Cat',
                'type' => 'expense',
            ])->id,
            'type' => 'debit',
            'amount' => 100,
            'description' => 'Other user',
            'transaction_date' => now()->toDateString(),
            'tags' => ['secret-tag'],
        ]);

        $response = $this->actingAs($this->user)->get(route('transactions.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->where('allTags', [])
        );
    }

    public function test_csv_export_respects_tag_filters_and_includes_tags_column(): void
    {
        $matching = Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $this->category->id,
            'type' => 'debit',
            'amount' => 1500,
            'description' => 'Family celebration',
            'transaction_date' => now()->toDateString(),
            'tags' => ['eid', 'family'],
        ]);

        foreach ([['eid'], ['family'], []] as $tags) {
            Transaction::create([
                'user_id' => $this->user->id,
                'account_id' => $this->account->id,
                'type' => 'debit',
                'amount' => 500,
                'description' => 'Excluded record',
                'transaction_date' => now()->toDateString(),
                'tags' => $tags,
            ]);
        }

        $response = $this->actingAs($this->user)->get(route('transactions.export', [
            'tags' => ['eid', 'family'],
        ]));

        $response->assertOk()
            ->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

        $csv = $response->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $csv);
        $lines = explode("\n", trim(substr($csv, 3)));
        $this->assertCount(2, $lines, 'Export must contain the header and only the matching record.');

        $headers = str_getcsv($lines[0]);
        $this->assertSame('Tags', $headers[10]);
        $row = array_combine($headers, str_getcsv($lines[1]));
        $this->assertSame($matching->id, $row['ID']);
        $this->assertSame('Family celebration', $row['Description']);
        $this->assertSame('eid,family', $row['Tags']);
    }

    public function test_transaction_tag_filters_apply_to_api_list_summary_and_discovery(): void
    {
        $this->actingAs($this->user, 'sanctum');

        $matching = Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 1500,
            'transaction_date' => now()->toDateString(),
            'tags' => ['eid', 'family'],
        ]);
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'credit',
            'amount' => 500,
            'transaction_date' => now()->toDateString(),
            'tags' => ['eid'],
        ]);

        $query = http_build_query(['tags' => ['eid', 'family']]);
        $this->getJson('/api/v1/transactions?'.$query)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $matching->id)
            ->assertJsonPath('data.0.tags', ['eid', 'family']);

        $this->getJson('/api/v1/transactions/summary?'.$query)
            ->assertOk()
            ->assertJsonPath('data.total_count', 1)
            ->assertJsonPath('data.outflow', 1500)
            ->assertJsonPath('data.inflow', 0)
            ->assertJsonPath('data.counts.all', 1)
            ->assertJsonPath('data.counts.credit', 0);

        $this->getJson('/api/v1/transactions?tag=family')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $matching->id);

        $this->getJson('/api/v1/transactions/tags')
            ->assertOk()
            ->assertJsonPath('data.tags', ['eid', 'family']);

        $this->actingAs(User::factory()->create(), 'sanctum')
            ->getJson('/api/v1/transactions/tags')
            ->assertOk()
            ->assertJsonPath('data.tags', []);
    }

    public function test_api_can_store_unicode_tags_with_combining_marks(): void
    {
        $tags = ['পরিবার', "cafe\u{0301}"];
        $response = $this->actingAs($this->user, 'sanctum')->postJson('/api/v1/transactions', [
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 100,
            'transaction_date' => now()->toDateString(),
            'tags' => $tags,
        ]);

        $response->assertCreated()->assertJsonPath('data.tags', $tags);
        $this->assertSame($tags, Transaction::findOrFail($response->json('data.id'))->tags);
    }

    public function test_api_can_update_unicode_tags_with_combining_marks(): void
    {
        $transaction = Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 100,
            'transaction_date' => now()->toDateString(),
            'tags' => ['family'],
        ]);
        $tags = ['পরিবার', "cafe\u{0301}"];

        $this->actingAs($this->user, 'sanctum')
            ->putJson('/api/v1/transactions/'.$transaction->id, ['tags' => $tags])
            ->assertOk()->assertJsonPath('data.tags', $tags);
        $this->assertSame($tags, $transaction->fresh()->tags);
    }

    public function test_api_rejects_unsupported_tag_characters_on_store_and_update(): void
    {
        $payload = [
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 100,
            'transaction_date' => now()->toDateString(),
        ];
        $this->actingAs($this->user, 'sanctum');
        $created = $this->postJson('/api/v1/transactions', $payload)->assertCreated();

        foreach (['family!', 'family/food', '🎉'] as $tag) {
            $this->postJson('/api/v1/transactions', [...$payload, 'tags' => [$tag]])
                ->assertUnprocessable()->assertJsonValidationErrors('tags.0');
            $this->putJson('/api/v1/transactions/'.$created->json('data.id'), ['tags' => [$tag]])
                ->assertUnprocessable()->assertJsonValidationErrors('tags.0');
        }
    }

    public function test_zero_is_preserved_as_a_valid_tag(): void
    {
        // Normalize keeps "0" but trims/dedupes like any other tag.
        $this->assertSame(['0', 'family'], TransactionService::normalizeTags(['0', '0', ' family ']));

        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 100,
            'transaction_date' => now()->toDateString(),
            'tags' => ['0'],
        ]);
        Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 500,
            'transaction_date' => now()->toDateString(),
            'tags' => ['family'],
        ]);

        // Discovery includes "0".
        $this->actingAs($this->user, 'sanctum')
            ->getJson('/api/v1/transactions/tags')
            ->assertOk()
            ->assertJsonPath('data.tags', ['0', 'family']);

        // Single-tag and multi-tag filtering match records tagged "0".
        $this->getJson('/api/v1/transactions?tag=0')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.tags', ['0']);
        $this->getJson('/api/v1/transactions?'.http_build_query(['tags' => ['0']]))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.tags', ['0']);

        // API create persists "0" and the summary stays tag-aware.
        $created = $this->postJson('/api/v1/transactions', [
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 200,
            'transaction_date' => now()->toDateString(),
            'tags' => ['0', '0'],
        ])->assertCreated();
        $this->assertSame(['0'], $created->json('data.tags'));
        $this->getJson('/api/v1/transactions/summary?'.http_build_query(['tags' => ['0']]))
            ->assertOk()
            ->assertJsonPath('data.total_count', 2)
            ->assertJsonPath('data.outflow', 300);
    }

    public function test_free_user_cannot_attach_receipt_via_web(): void
    {
        Storage::fake('public');
        $this->seed(SubscriptionPlanSeeder::class);

        $freePlan = SubscriptionPlan::where('slug', 'free')->first();
        Subscription::create([
            'user_id' => $this->user->id,
            'plan_id' => $freePlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $file = UploadedFile::fake()->image('receipt.jpg');

        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $this->account->id,
            'type' => 'debit',
            'amount' => 1500,
            'description' => 'Test with receipt',
            'transaction_date' => now()->toDateString(),
            'receipt' => $file,
        ]);

        $response->assertSessionHas('error', 'Receipt upload is a Pro feature. Please upgrade your subscription to attach receipts.');
    }

    public function test_pro_user_can_attach_receipt_via_web(): void
    {
        Storage::fake('public');
        $this->seed(SubscriptionPlanSeeder::class);

        $proPlan = SubscriptionPlan::where('slug', 'pro')->first();
        Subscription::create([
            'user_id' => $this->user->id,
            'plan_id' => $proPlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $file = UploadedFile::fake()->image('receipt.jpg');

        $response = $this->from(route('transactions.index'))
            ->actingAs($this->user)
            ->post(route('transactions.store'), [
                'account_id' => $this->account->id,
                'type' => 'debit',
                'amount' => 1500,
                'description' => 'Test with receipt Pro',
                'transaction_date' => now()->toDateString(),
                'receipt' => $file,
            ]);

        $response->assertRedirect(route('transactions.index'));
        $transaction = Transaction::where('description', 'Test with receipt Pro')->first();
        $this->assertNotNull($transaction);
        $this->assertNotNull($transaction->metadata['receipt_path'] ?? null);
        Storage::disk('public')->assertExists($transaction->metadata['receipt_path']);
    }
}
