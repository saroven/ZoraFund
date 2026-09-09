<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class LedgerApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_list_and_create_accounts(): void
    {
        $user = User::factory()->create();

        // Create account via API
        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/accounts', [
                'name' => 'City Bank Savings',
                'type' => 'bank',
                'initial_balance' => 50000,
                'currency' => 'BDT',
            ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Account created successfully.',
                'data' => [
                    'name' => 'City Bank Savings',
                    'balance' => 50000,
                ],
            ]);

        $accountId = $response->json('data.id');

        // List accounts
        $listResponse = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/accounts');

        $listResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'accounts' => [
                        [
                            'id' => $accountId,
                            'name' => 'City Bank Savings',
                        ],
                    ],
                ],
            ]);
    }

    public function test_user_can_create_and_filter_transactions(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Main Checking',
            'type' => 'bank',
            'initial_balance' => 10000,
            'balance' => 10000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);

        $category = Category::create([
            'user_id' => $user->id,
            'type' => 'expense',
            'name' => 'Food & Dining',
        ]);

        // Create expense transaction
        $createResponse = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/transactions', [
                'account_id' => $account->id,
                'category_id' => $category->id,
                'type' => 'debit',
                'amount' => 1500,
                'transaction_date' => now()->toDateString(),
                'description' => 'Dinner with family',
            ]);

        $createResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'amount' => 1500,
                    'type' => 'debit',
                    'description' => 'Dinner with family',
                ],
            ]);

        // Verify account balance updated
        $this->assertEquals(8500, $account->fresh()->balance);

        // Fetch transaction list with pagination
        $listResponse = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/transactions?per_page=10');

        $listResponse->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => [
                    '*' => ['id', 'amount', 'type', 'account', 'category'],
                ],
                'meta' => [
                    'pagination' => [
                        'current_page',
                        'per_page',
                        'total',
                        'has_more',
                    ],
                ],
            ]);
    }

    public function test_idempotency_prevents_duplicate_transaction_creation(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Main Checking',
            'type' => 'bank',
            'initial_balance' => 10000,
            'balance' => 10000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);

        $idempotencyKey = Str::uuid()->toString();

        $payload = [
            'account_id' => $account->id,
            'type' => 'debit',
            'amount' => 2000,
            'transaction_date' => now()->toDateString(),
            'description' => 'Utility Bill',
        ];

        // First attempt with Idempotency-Key
        $firstResponse = $this->actingAs($user, 'sanctum')
            ->withHeader('Idempotency-Key', $idempotencyKey)
            ->postJson('/api/v1/transactions', $payload);

        $firstResponse->assertStatus(201);
        $firstId = $firstResponse->json('data.id');

        // Immediate duplicate retry with same Idempotency-Key
        $secondResponse = $this->actingAs($user, 'sanctum')
            ->withHeader('Idempotency-Key', $idempotencyKey)
            ->postJson('/api/v1/transactions', $payload);

        // Must return cached response with same transaction ID and NOT double-charge account
        $secondResponse->assertStatus(201);
        $this->assertEquals($firstId, $secondResponse->json('data.id'));

        // Only 1 transaction should exist in database
        $this->assertEquals(1, Transaction::where('user_id', $user->id)->count());

        // Account balance should only be debited once (10000 - 2000 = 8000)
        $this->assertEquals(8000, $account->fresh()->balance);
    }
}
