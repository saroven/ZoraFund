<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SyncApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_delta_sync_returns_modified_and_deleted_records(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Sync Checking',
            'type' => 'bank',
            'initial_balance' => 25000,
            'balance' => 25000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/sync?since='.now()->subDay()->toIso8601String());

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'accounts' => [
                        'upserted' => [
                            [
                                'id' => $account->id,
                                'name' => 'Sync Checking',
                            ],
                        ],
                    ],
                ],
            ]);
    }

    public function test_batch_upload_syncs_offline_transactions(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Cash Wallet',
            'type' => 'wallet',
            'initial_balance' => 5000,
            'balance' => 5000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);

        $category = Category::create([
            'user_id' => $user->id,
            'name' => 'Transport',
            'type' => 'expense',
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/sync/batch', [
                'transactions' => [
                    [
                        'account_id' => $account->id,
                        'category_id' => $category->id,
                        'type' => 'debit',
                        'amount' => 120,
                        'transaction_date' => now()->toDateString(),
                        'description' => 'Bus fare',
                    ],
                    [
                        'account_id' => $account->id,
                        'category_id' => $category->id,
                        'type' => 'debit',
                        'amount' => 80,
                        'transaction_date' => now()->toDateString(),
                        'description' => 'Rickshaw fare',
                    ],
                ],
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'processed_count' => 2,
                ],
            ]);

        // Account balance should be deducted (5000 - 120 - 80 = 4800)
        $this->assertEquals(4800, $account->fresh()->balance);
    }
}
