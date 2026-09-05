<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CategoryTest extends TestCase
{
    use RefreshDatabase;

    private User $user;
    private User $otherUser;
    private Account $account;

    protected function setUp(): void
    {
        parent::setUp();

        $this->user = User::factory()->create();
        $this->otherUser = User::factory()->create();

        $this->account = Account::create([
            'user_id' => $this->user->id,
            'name' => 'Primary Checking',
            'type' => 'bank',
            'balance' => 50000,
            'currency' => 'BDT',
        ]);
    }

    public function test_user_categories_scope_returns_system_and_owned_categories_when_authenticated(): void
    {
        $systemCat = new Category(['name' => 'Salary', 'type' => 'income', 'is_system' => true]);
        $systemCat->save();

        $userCat = new Category(['name' => 'Consulting', 'type' => 'income']);
        $userCat->user_id = $this->user->id;
        $userCat->save();

        $otherCat = new Category(['name' => 'Other Guy Hobby', 'type' => 'income']);
        $otherCat->user_id = $this->otherUser->id;
        $otherCat->save();

        $this->actingAs($this->user);

        $categories = Category::userCategories($this->user->id)->get();

        $names = $categories->pluck('name');
        $this->assertTrue($names->contains('Salary'), 'System category must be included');
        $this->assertTrue($names->contains('Consulting'), 'User custom category must be included');
        $this->assertFalse($names->contains('Other Guy Hobby'), 'Other user custom category must NOT be included');
    }

    public function test_user_can_create_transaction_with_system_category(): void
    {
        $systemCat = new Category(['name' => 'Groceries', 'type' => 'expense', 'is_system' => true]);
        $systemCat->save();

        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $this->account->id,
            'category_id' => $systemCat->id,
            'type' => 'debit',
            'amount' => 1500,
            'transaction_date' => now()->toDateString(),
            'description' => 'Weekly vegetables',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'category_id' => $systemCat->id,
            'amount' => 1500,
            'description' => 'Weekly vegetables',
        ]);
    }

    public function test_user_can_create_transaction_with_own_custom_category(): void
    {
        $userCat = new Category(['name' => 'Gym & Fitness', 'type' => 'expense']);
        $userCat->user_id = $this->user->id;
        $userCat->save();

        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $this->account->id,
            'category_id' => $userCat->id,
            'type' => 'debit',
            'amount' => 2000,
            'transaction_date' => now()->toDateString(),
            'description' => 'Gym subscription',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('transactions', [
            'user_id' => $this->user->id,
            'category_id' => $userCat->id,
            'amount' => 2000,
        ]);
    }

    public function test_user_cannot_create_transaction_with_another_users_category(): void
    {
        $victimCat = new Category(['name' => 'Secret Vault', 'type' => 'expense']);
        $victimCat->user_id = $this->otherUser->id;
        $victimCat->save();

        $response = $this->actingAs($this->user)->post(route('transactions.store'), [
            'account_id' => $this->account->id,
            'category_id' => $victimCat->id,
            'type' => 'debit',
            'amount' => 500,
            'transaction_date' => now()->toDateString(),
            'description' => 'Exploit attempt',
        ]);

        $response->assertSessionHasErrors('category_id');
        $this->assertDatabaseMissing('transactions', [
            'description' => 'Exploit attempt',
        ]);
    }

    public function test_user_can_create_budget_with_system_category(): void
    {
        $systemCat = new Category(['name' => 'Healthcare', 'type' => 'expense', 'is_system' => true]);
        $systemCat->save();

        $response = $this->actingAs($this->user)->post(route('budgets.store'), [
            'category_id' => $systemCat->id,
            'amount' => 5000,
            'month' => now()->format('Y-m'),
            'notes' => 'Medical reserve',
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('budgets', [
            'user_id' => $this->user->id,
            'category_id' => $systemCat->id,
            'amount' => 5000,
        ]);
    }

    public function test_user_can_create_budget_with_own_custom_category(): void
    {
        $userCat = new Category(['name' => 'Gaming', 'type' => 'expense']);
        $userCat->user_id = $this->user->id;
        $userCat->save();

        $response = $this->actingAs($this->user)->post(route('budgets.store'), [
            'category_id' => $userCat->id,
            'amount' => 3000,
            'month' => now()->format('Y-m'),
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('budgets', [
            'user_id' => $this->user->id,
            'category_id' => $userCat->id,
            'amount' => 3000,
        ]);
    }

    public function test_user_can_delete_own_category(): void
    {
        $userCat = new Category(['name' => 'Custom Stuff', 'type' => 'expense']);
        $userCat->user_id = $this->user->id;
        $userCat->save();

        $response = $this->actingAs($this->user)->delete(route('categories.destroy', $userCat->id));

        $response->assertRedirect();
        $this->assertDatabaseMissing('categories', ['id' => $userCat->id]);
    }

    public function test_user_can_delete_own_category_with_transactions_and_budgets(): void
    {
        $userCat = new Category(['name' => 'Gym', 'type' => 'expense']);
        $userCat->user_id = $this->user->id;
        $userCat->save();

        \App\Modules\Transaction\Models\Transaction::create([
            'user_id' => $this->user->id,
            'account_id' => $this->account->id,
            'category_id' => $userCat->id,
            'type' => 'debit',
            'amount' => 500,
            'transaction_date' => now()->toDateString(),
        ]);

        \App\Modules\Budget\Models\Budget::create([
            'user_id' => $this->user->id,
            'category_id' => $userCat->id,
            'amount' => 1000,
            'month' => now()->format('Y-m'),
        ]);

        $response = $this->actingAs($this->user)->delete(route('categories.destroy', $userCat->id));

        $response->assertRedirect();
        $this->assertDatabaseMissing('categories', ['id' => $userCat->id]);
    }

    public function test_user_cannot_delete_system_category(): void
    {
        $systemCat = new Category(['name' => 'Rent', 'type' => 'expense', 'is_system' => true]);
        $systemCat->save();

        $response = $this->actingAs($this->user)->delete(route('categories.destroy', $systemCat->id));

        $response->assertRedirect();
        $response->assertSessionHas('error', 'Default system categories cannot be deleted.');
        $this->assertDatabaseHas('categories', ['id' => $systemCat->id]);
    }

    public function test_user_cannot_delete_another_users_category(): void
    {
        $otherCat = new Category(['name' => 'Secret Vault', 'type' => 'expense']);
        $otherCat->user_id = $this->otherUser->id;
        $otherCat->save();

        $response = $this->actingAs($this->user)->delete(route('categories.destroy', $otherCat->id));

        $response->assertRedirect();
        $response->assertSessionHas('error', 'Unauthorized category deletion.');
        $this->assertDatabaseHas('categories', ['id' => $otherCat->id]);
    }

    public function test_deleting_nonexistent_category_returns_error(): void
    {
        $response = $this->actingAs($this->user)->delete(route('categories.destroy', '00000000-0000-0000-0000-000000000000'));

        $response->assertRedirect();
        $response->assertSessionHas('error', 'Category not found.');
    }

    public function test_user_can_create_custom_category_for_all_types(): void
    {
        // 1. Expense
        $res1 = $this->actingAs($this->user)->post(route('categories.store'), [
            'name'  => 'Coffee & Snacks',
            'type'  => 'expense',
            'color' => '#e11d48',
        ]);
        $res1->assertRedirect();
        $this->assertDatabaseHas('categories', [
            'user_id' => $this->user->id,
            'name'    => 'Coffee & Snacks',
            'type'    => 'expense',
            'color'   => '#e11d48',
        ]);

        // 2. Income
        $res2 = $this->actingAs($this->user)->post(route('categories.store'), [
            'name'  => 'Side Hustle',
            'type'  => 'income',
            'color' => '#059669',
        ]);
        $res2->assertRedirect();
        $this->assertDatabaseHas('categories', [
            'user_id' => $this->user->id,
            'name'    => 'Side Hustle',
            'type'    => 'income',
            'color'   => '#059669',
        ]);

        // 3. Transfer
        $res3 = $this->actingAs($this->user)->post(route('categories.store'), [
            'name'  => 'DPS Savings Allocation',
            'type'  => 'transfer',
            'color' => '#2563eb',
        ]);
        $res3->assertRedirect();
        $this->assertDatabaseHas('categories', [
            'user_id' => $this->user->id,
            'name'    => 'DPS Savings Allocation',
            'type'    => 'transfer',
            'color'   => '#2563eb',
        ]);
    }
}
