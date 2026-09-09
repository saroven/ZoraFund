<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Account\Models\Account;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DebtApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_manage_debts_and_simulate_payoff(): void
    {
        $user = User::factory()->create();

        $account = Account::create([
            'user_id' => $user->id,
            'name' => 'Salary Checking',
            'type' => 'bank',
            'initial_balance' => 50000,
            'balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
        ]);

        $debtResponse = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/debts', [
                'name' => 'Car Loan',
                'type' => 'car_loan',
                'total_amount' => 100000,
                'interest_rate' => 9.5,
                'minimum_payment' => 5000,
                'due_date' => now()->addDays(15)->toDateString(),
            ]);

        $debtResponse->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'name' => 'Car Loan',
                    'total_amount' => 100000,
                    'current_balance' => 100000,
                ],
            ]);

        $debtId = $debtResponse->json('data.id');

        // Record a payment
        $paymentResponse = $this->actingAs($user, 'sanctum')
            ->postJson("/api/v1/debts/{$debtId}/payments", [
                'amount' => 5000,
                'account_id' => $account->id,
            ]);

        $paymentResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'amount_paid' => 5000,
                ],
            ]);

        // Verify simulation endpoint
        $simResponse = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/debts/simulation?extra_monthly=2000&strategy=snowball');

        $simResponse->assertStatus(200)
            ->assertJson(['success' => true]);
    }
}
