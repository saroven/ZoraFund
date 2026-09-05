<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Subscriptions\Models\Subscription;
use App\Modules\Transaction\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SubscriptionsTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    private function expenseCategory(string $name = 'Streaming'): Category
    {
        return Category::create([
            'user_id' => $this->user->id,
            'name'    => $name,
            'type'    => 'expense',
        ]);
    }

    public function test_user_can_view_subscriptions_index_page(): void
    {
        Subscription::create([
            'user_id'       => $this->user->id,
            'category_id'   => $this->expenseCategory()->id,
            'name'          => 'Netflix Premium',
            'amount'        => 1500,
            'frequency'     => 'monthly',
            'next_due_date' => now()->addDays(5)->toDateString(),
            'status'        => 'active',
        ]);

        $response = $this->actingAs($this->user)->get(route('subscriptions.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page
            ->component('Subscriptions/Index')
            ->has('subscriptions', 1)
            ->has('summary')
            ->has('accounts')
            ->has('categories')
        );
    }

    public function test_user_can_create_recurring_subscription(): void
    {
        $category = $this->expenseCategory('Utilities');

        $payload = [
            'name'          => 'Fiber Internet',
            'description'   => '100 Mbps home connection',
            'amount'        => 2000,
            'category_id'   => $category->id,
            'frequency'     => 'monthly',
            'next_due_date' => now()->addDays(10)->toDateString(),
            'reminder_days' => 5,
        ];

        $response = $this->actingAs($this->user)->post(route('subscriptions.store'), $payload);

        $response->assertRedirect();
        $this->assertDatabaseHas('subscriptions', [
            'user_id'     => $this->user->id,
            'name'        => 'Fiber Internet',
            'amount'      => 2000,
            'category_id' => $category->id,
        ]);
    }

    public function test_create_rejects_other_users_account(): void
    {
        $otherUser = User::factory()->create();
        $otherAccount = Account::create([
            'user_id' => $otherUser->id,
            'name'    => 'Other Bank',
            'type'    => 'bank',
            'balance' => 10000,
        ]);

        $response = $this->actingAs($this->user)->post(route('subscriptions.store'), [
            'name'          => 'Sneaky Sub',
            'amount'        => 1000,
            'frequency'     => 'monthly',
            'next_due_date' => now()->addDays(5)->toDateString(),
            'account_id'    => $otherAccount->id,
        ]);

        $response->assertSessionHasErrors('account_id');
        $this->assertDatabaseMissing('subscriptions', ['name' => 'Sneaky Sub']);
    }

    public function test_create_rejects_other_users_category(): void
    {
        $otherUser = User::factory()->create();
        $otherCategory = Category::create([
            'user_id' => $otherUser->id,
            'name'    => 'Secret Category',
            'type'    => 'expense',
        ]);

        $response = $this->actingAs($this->user)->post(route('subscriptions.store'), [
            'name'          => 'Sneaky Sub',
            'amount'        => 1000,
            'category_id'   => $otherCategory->id,
            'frequency'     => 'monthly',
            'next_due_date' => now()->addDays(5)->toDateString(),
        ]);

        $response->assertSessionHasErrors('category_id');
        $this->assertDatabaseMissing('subscriptions', ['name' => 'Sneaky Sub']);
    }

    public function test_user_can_update_recurring_subscription(): void
    {
        $sub = Subscription::create([
            'user_id'       => $this->user->id,
            'name'          => 'Cloud Hosting',
            'amount'        => 3000,
            'frequency'     => 'monthly',
            'next_due_date' => now()->addDays(12)->toDateString(),
            'status'        => 'active',
        ]);

        $response = $this->actingAs($this->user)->put(route('subscriptions.update', $sub->id), [
            'name'   => 'Cloud Hosting Pro',
            'amount' => 4500,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('subscriptions', [
            'id'     => $sub->id,
            'name'   => 'Cloud Hosting Pro',
            'amount' => 4500,
        ]);
    }

    public function test_user_cannot_touch_other_users_subscription(): void
    {
        $otherUser = User::factory()->create();
        $sub = Subscription::create([
            'user_id'       => $otherUser->id,
            'name'          => 'Secret Sub',
            'amount'        => 999,
            'frequency'     => 'monthly',
            'next_due_date' => now()->addDays(5)->toDateString(),
            'status'        => 'active',
        ]);

        // BelongsToUser global scope hides foreign rows → 404 (abort_if 403 is backstop).
        $this->actingAs($this->user)->put(route('subscriptions.update', $sub->id), ['name' => 'Hijacked'])
            ->assertNotFound();
        $this->actingAs($this->user)->delete(route('subscriptions.destroy', $sub->id))
            ->assertNotFound();
        $this->actingAs($this->user)->post(route('subscriptions.mark-paid', $sub->id))
            ->assertNotFound();
        $this->actingAs($this->user)->post(route('subscriptions.toggle-status', $sub->id))
            ->assertNotFound();

        $this->assertDatabaseHas('subscriptions', [
            'id'   => $sub->id,
            'name' => 'Secret Sub',
        ]);
    }

    public function test_user_can_delete_recurring_subscription(): void
    {
        $sub = Subscription::create([
            'user_id'       => $this->user->id,
            'name'          => 'Magazine Subscription',
            'amount'        => 500,
            'frequency'     => 'monthly',
            'next_due_date' => now()->addDays(3)->toDateString(),
        ]);

        $response = $this->actingAs($this->user)->delete(route('subscriptions.destroy', $sub->id));

        $response->assertRedirect();
        $this->assertSoftDeleted('subscriptions', ['id' => $sub->id]);
    }

    public function test_user_can_mark_subscription_paid_and_due_date_advances(): void
    {
        $dueDate = now()->parse('2026-09-01');
        $sub = Subscription::create([
            'user_id'       => $this->user->id,
            'name'          => 'House Rent',
            'amount'        => 25000,
            'frequency'     => 'monthly',
            'next_due_date' => $dueDate->toDateString(),
            'status'        => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('subscriptions.mark-paid', $sub->id));

        $response->assertRedirect();
        $sub->refresh();
        $this->assertEquals('2026-10-01', $sub->next_due_date->toDateString());
        $this->assertNotNull($sub->last_paid_date);
    }

    public function test_user_can_mark_paid_with_auto_record_transaction(): void
    {
        $account = Account::create([
            'user_id'        => $this->user->id,
            'name'           => 'City Bank Checking',
            'type'           => 'bank',
            'balance'        => 50000,
            'account_number' => '1234567890',
        ]);

        $category = $this->expenseCategory('Gym');

        $sub = Subscription::create([
            'user_id'       => $this->user->id,
            'account_id'    => $account->id,
            'category_id'   => $category->id,
            'name'          => 'Gym Membership',
            'amount'        => 2000,
            'frequency'     => 'monthly',
            'next_due_date' => now()->toDateString(),
            'auto_record'   => true,
            'status'        => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('subscriptions.mark-paid', $sub->id));

        $response->assertRedirect();
        $this->assertDatabaseHas('transactions', [
            'user_id'     => $this->user->id,
            'account_id'  => $account->id,
            'category_id' => $category->id,
            'type'        => 'debit',
            'amount'      => 2000,
            'payee'       => 'Gym Membership',
        ]);

        $account->refresh();
        $this->assertEquals(48000, $account->balance);
    }

    public function test_mark_paid_is_idempotent_per_date(): void
    {
        $account = Account::create([
            'user_id' => $this->user->id,
            'name'    => 'Main Account',
            'type'    => 'bank',
            'balance' => 50000,
        ]);

        $sub = Subscription::create([
            'user_id'       => $this->user->id,
            'account_id'    => $account->id,
            'name'          => 'Daily Pass',
            'amount'        => 500,
            'frequency'     => 'daily',
            'next_due_date' => now()->toDateString(),
            'auto_record'   => true,
            'status'        => 'active',
        ]);

        $this->actingAs($this->user)->post(route('subscriptions.mark-paid', $sub->id), [
            'paid_date' => now()->toDateString(),
        ])->assertRedirect();

        // Same paid_date again must not double-post the ledger entry.
        $this->actingAs($this->user)->post(route('subscriptions.mark-paid', $sub->id), [
            'paid_date' => now()->toDateString(),
        ])->assertStatus(422);

        $this->assertEquals(1, \App\Modules\Transaction\Models\Transaction::where('payee', 'Daily Pass')->count());
    }

    public function test_user_can_toggle_subscription_status(): void
    {
        $sub = Subscription::create([
            'user_id'       => $this->user->id,
            'name'          => 'Spotify Family',
            'amount'        => 300,
            'frequency'     => 'monthly',
            'next_due_date' => now()->addDays(5)->toDateString(),
            'status'        => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('subscriptions.toggle-status', $sub->id));
        $response->assertRedirect();
        $this->assertEquals('paused', $sub->fresh()->status);

        $response = $this->actingAs($this->user)->post(route('subscriptions.toggle-status', $sub->id));
        $response->assertRedirect();
        $this->assertEquals('active', $sub->fresh()->status);
    }

    public function test_cancelled_subscription_cannot_be_resumed(): void
    {
        $sub = Subscription::create([
            'user_id'       => $this->user->id,
            'name'          => 'Old Service',
            'amount'        => 300,
            'frequency'     => 'monthly',
            'next_due_date' => now()->addDays(5)->toDateString(),
            'status'        => 'cancelled',
        ]);

        $this->actingAs($this->user)->post(route('subscriptions.toggle-status', $sub->id))
            ->assertStatus(422);
        $this->assertEquals('cancelled', $sub->fresh()->status);
    }

    public function test_user_can_mark_paid_with_explicit_account_and_date(): void
    {
        $account = Account::create([
            'user_id'        => $this->user->id,
            'name'           => 'Custom Bank',
            'type'           => 'bank',
            'balance'        => 20000,
            'account_number' => '9988776655',
        ]);

        $sub = Subscription::create([
            'user_id'       => $this->user->id,
            'name'          => 'Internet Service',
            'amount'        => 1500,
            'frequency'     => 'monthly',
            'next_due_date' => '2026-09-01',
            'auto_record'   => false, // Was false initially
            'status'        => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('subscriptions.mark-paid', $sub->id), [
            'paid_date'          => '2026-09-02',
            'account_id'         => $account->id,
            'record_transaction' => true,
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('transactions', [
            'user_id'    => $this->user->id,
            'account_id' => $account->id,
            'type'       => 'debit',
            'amount'     => 1500,
            'payee'      => 'Internet Service',
        ]);

        $this->assertEquals(18500, $account->fresh()->balance);
        $this->assertEquals('2026-10-01', $sub->fresh()->next_due_date->toDateString());
        $this->assertEquals('2026-09-02', $sub->fresh()->last_paid_date->toDateString());
    }

    public function test_user_can_mark_paid_without_creating_transaction(): void
    {
        $account = Account::create([
            'user_id'        => $this->user->id,
            'name'           => 'Bank Account',
            'type'           => 'bank',
            'balance'        => 10000,
            'account_number' => '1122334455',
        ]);

        $sub = Subscription::create([
            'user_id'       => $this->user->id,
            'account_id'    => $account->id,
            'name'          => 'Software License',
            'amount'        => 2000,
            'frequency'     => 'monthly',
            'next_due_date' => '2026-09-05',
            'auto_record'   => true, // Was true, but explicitly opted out in markPaid
            'status'        => 'active',
        ]);

        $response = $this->actingAs($this->user)->post(route('subscriptions.mark-paid', $sub->id), [
            'paid_date'          => '2026-09-05',
            'record_transaction' => false,
        ]);

        $response->assertRedirect();
        // Balance remains unchanged
        $this->assertEquals(10000, $account->fresh()->balance);
        // Due date advances
        $this->assertEquals('2026-10-05', $sub->fresh()->next_due_date->toDateString());
    }
}
