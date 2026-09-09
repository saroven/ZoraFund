<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Billing\Models\Subscription;
use App\Modules\Billing\Models\SubscriptionPlan;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use Database\Seeders\SubscriptionPlanSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TransactionReceiptTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(SubscriptionPlanSeeder::class);
    }

    private function grantPro(User $user): void
    {
        $proPlan = SubscriptionPlan::where('slug', 'pro')->first();
        Subscription::create([
            'user_id' => $user->id,
            'plan_id' => $proPlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);
    }

    private function createAccount(User $user): Account
    {
        return Account::create([
            'user_id' => $user->id,
            'name' => 'Main Account',
            'type' => 'bank',
            'initial_balance' => 10000,
            'balance' => 10000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);
    }

    private function createTransaction(User $user, Account $account): Transaction
    {
        $category = Category::create([
            'user_id' => $user->id,
            'type' => 'expense',
            'name' => 'Shopping',
        ]);

        $tx = new Transaction([
            'account_id' => $account->id,
            'category_id' => $category->id,
            'type' => 'debit',
            'amount' => 1500,
            'transaction_date' => now()->toDateString(),
            'description' => 'Grocery shopping',
        ]);
        $tx->user_id = $user->id;
        $tx->save();

        return $tx;
    }

    public function test_user_can_upload_receipt_image(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $this->grantPro($user);
        $account = $this->createAccount($user);
        $transaction = $this->createTransaction($user, $account);

        $file = UploadedFile::fake()->image('grocery_receipt.jpg', 600, 800)->size(1200);

        $response = $this->actingAs($user, 'sanctum')
            ->postJson("/api/v1/transactions/{$transaction->id}/receipt", [
                'receipt' => $file,
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Receipt uploaded and attached successfully.',
                'data' => [
                    'id' => $transaction->id,
                    'has_receipt' => true,
                ],
            ]);

        $this->assertNotNull($response->json('data.receipt_url'));

        $fresh = $transaction->fresh();
        $path = $fresh->metadata['receipt_path'] ?? null;
        $this->assertNotNull($path);
        Storage::disk('public')->assertExists($path);
    }

    public function test_free_user_cannot_upload_receipt_image(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        // Free user (has no active Pro subscription)
        $freePlan = SubscriptionPlan::where('slug', 'free')->first();
        Subscription::create([
            'user_id' => $user->id,
            'plan_id' => $freePlan->id,
            'status' => 'active',
            'starts_at' => now(),
        ]);

        $account = $this->createAccount($user);
        $transaction = $this->createTransaction($user, $account);

        $file = UploadedFile::fake()->image('grocery_receipt.jpg', 600, 800)->size(1200);

        $response = $this->actingAs($user, 'sanctum')
            ->postJson("/api/v1/transactions/{$transaction->id}/receipt", [
                'receipt' => $file,
            ]);

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'message' => 'Receipt and invoice attachment is a Pro tier feature. Please upgrade your subscription.',
            ]);
    }

    public function test_receipt_upload_validates_file_mimes_and_size(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $this->grantPro($user);
        $account = $this->createAccount($user);
        $transaction = $this->createTransaction($user, $account);

        // Invalid MIME type (e.g. .txt)
        $invalidFile = UploadedFile::fake()->create('document.txt', 100, 'text/plain');

        $response = $this->actingAs($user, 'sanctum')
            ->postJson("/api/v1/transactions/{$transaction->id}/receipt", [
                'receipt' => $invalidFile,
            ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['receipt']);
    }

    public function test_user_cannot_upload_receipt_to_other_users_transaction(): void
    {
        Storage::fake('public');

        $userA = User::factory()->create();
        $this->grantPro($userA);
        $userB = User::factory()->create();
        $accountB = $this->createAccount($userB);
        $transactionB = $this->createTransaction($userB, $accountB);

        $file = UploadedFile::fake()->image('receipt.png');

        $response = $this->actingAs($userA, 'sanctum')
            ->postJson("/api/v1/transactions/{$transactionB->id}/receipt", [
                'receipt' => $file,
            ]);

        $response->assertStatus(404);
    }

    public function test_user_can_delete_attached_receipt(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $account = $this->createAccount($user);
        $transaction = $this->createTransaction($user, $account);

        $filePath = "receipts/{$user->id}/test_receipt.jpg";
        Storage::disk('public')->put($filePath, 'fake content');

        $transaction->metadata = [
            'receipt_path' => $filePath,
            'receipt_url' => Storage::disk('public')->url($filePath),
        ];
        $transaction->save();

        $response = $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/v1/transactions/{$transaction->id}/receipt");

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Receipt removed successfully.',
                'data' => [
                    'id' => $transaction->id,
                    'has_receipt' => false,
                    'receipt_url' => null,
                ],
            ]);

        Storage::disk('public')->assertMissing($filePath);
        $fresh = $transaction->fresh();
        $this->assertArrayNotHasKey('receipt_path', $fresh->metadata ?? []);
    }
}
