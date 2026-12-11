<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Account\Resources\V1\AccountResource;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Resources\V1\DebtResource;
use App\Modules\Goal\Models\Goal;
use App\Modules\Goal\Resources\V1\GoalResource;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Resources\V1\RecurringResource;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Resources\V1\CategoryResource;
use App\Modules\Transaction\Resources\V1\TransactionResource;
use App\Services\OpenApi\OpenApiSpecBuilder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\MissingValue;
use PHPUnit\Framework\Attributes\Group;
use Tests\TestCase;

/**
 * Guards against spec drift: every key a resource actually returns
 * must be documented in the OpenAPI components.
 */
#[Group('openapi')]
class OpenApiResourceParityTest extends TestCase
{
    use RefreshDatabase;

    private function spec(): array
    {
        return app(OpenApiSpecBuilder::class)->build();
    }

    private function schemas(): array
    {
        return $this->spec()['components']['schemas'];
    }

    public function test_debt_resource_keys_are_documented(): void
    {
        $user = User::factory()->create();
        $debt = Debt::create([
            'user_id' => $user->id,
            'name' => 'City Bank Credit Card',
            'type' => 'credit_card',
            'lender_name' => 'City Bank',
            'total_amount' => 50000,
            'current_balance' => 35000,
            'interest_rate' => 18.5,
            'minimum_payment' => 2500,
            'next_payment_date' => '2026-10-15',
            'status' => 'active',
        ]);

        $payload = (new DebtResource($debt))->toArray(Request::create('/'));
        // Strip conditional (MissingValue) entries — only assert loaded keys.
        $payload = array_filter(
            $payload,
            fn ($v) => ! $v instanceof MissingValue
        );
        $documented = array_keys($this->schemas()['DebtResource']['properties']);

        $missing = array_diff(array_keys($payload), $documented);
        $this->assertSame(
            [],
            array_values($missing),
            'DebtResource returns undocumented keys: '.implode(', ', $missing)
        );

        // Lender must actually flow through (column is lender_name).
        $this->assertSame('City Bank', $payload['lender']);
    }

    public function test_dashboard_response_documents_debt_and_trend_keys(): void
    {
        $dataProps = array_keys($this->schemas()['DashboardResponse']['properties']['data']['properties']);

        foreach (['upcoming_debts', 'category_breakdown', 'monthly_trend'] as $key) {
            $this->assertContains($key, $dataProps, "DashboardResponse.data missing: {$key}");
        }
    }

    public function test_simulation_response_matches_simulator_shape(): void
    {
        $schemas = $this->schemas();
        $dataProps = array_keys($schemas['DebtSimulationResponse']['properties']['data']['properties']);

        $this->assertContains('snowball', $dataProps);
        $this->assertContains('avalanche', $dataProps);

        $resultProps = array_keys($schemas['DebtSimulationResult']['properties']);
        foreach (['strategy', 'feasible', 'months', 'total_interest', 'starting_total', 'payoff_order'] as $key) {
            $this->assertContains($key, $resultProps, "DebtSimulationResult missing: {$key}");
        }

        // Stale keys from the old flat shape must be gone.
        $this->assertNotContains('total_debt', $resultProps);
        $this->assertNotContains('months_to_debt_free', $resultProps);
    }

    private function assertResourceDocumented(string $schema, array $payload): void
    {
        $payload = array_filter(
            $payload,
            fn ($v) => ! $v instanceof MissingValue
        );
        $documented = array_keys($this->schemas()[$schema]['properties'] ?? []);
        $missing = array_diff(array_keys($payload), $documented);
        $this->assertSame([], array_values($missing), "{$schema} returns undocumented keys: ".implode(', ', $missing));
    }

    private function seedUser(): User
    {
        $user = User::factory()->create();
        Account::create([
            'user_id' => $user->id,
            'name' => 'Parity Checking',
            'type' => 'bank',
            'balance' => 50000,
            'initial_balance' => 50000,
            'currency' => 'BDT',
            'is_active' => true,
            'include_in_net_worth' => true,
        ]);

        return $user;
    }

    public function test_recurring_resource_keys_are_documented(): void
    {
        $user = $this->seedUser();
        $rule = RecurringTransaction::create([
            'user_id' => $user->id,
            'name' => 'Fiber Internet',
            'type' => 'expense',
            'amount' => 2000,
            'frequency' => 'monthly',
            'next_due_date' => '2026-10-01',
            'status' => 'active',
        ]);

        $this->assertResourceDocumented(
            'RecurringResource',
            (new RecurringResource($rule))->toArray(Request::create('/'))
        );
    }

    public function test_transaction_resource_keys_are_documented(): void
    {
        $user = $this->seedUser();
        $tx = Transaction::create([
            'user_id' => $user->id,
            'account_id' => $user->accounts()->first()->id,
            'type' => 'debit',
            'amount' => 1250,
            'transaction_date' => '2026-09-09',
            'description' => 'Parity probe',
        ]);

        $this->assertResourceDocumented(
            'TransactionResource',
            (new TransactionResource($tx))->toArray(Request::create('/'))
        );
    }

    public function test_goal_resource_keys_are_documented(): void
    {
        $user = $this->seedUser();
        $goal = Goal::create([
            'user_id' => $user->id,
            'name' => 'Emergency Fund',
            'target_amount' => 300000,
            'current_amount' => 180000,
            'status' => 'active',
        ]);

        $this->assertResourceDocumented(
            'GoalResource',
            (new GoalResource($goal))->toArray(Request::create('/'))
        );
    }

    public function test_category_resource_keys_are_documented(): void
    {
        $user = $this->seedUser();
        $category = Category::create([
            'user_id' => $user->id,
            'name' => 'Groceries',
            'type' => 'expense',
            'color' => '#10B981',
        ]);

        $this->assertResourceDocumented(
            'CategoryResource',
            (new CategoryResource($category))->toArray(Request::create('/'))
        );
    }

    public function test_account_resource_keys_are_documented(): void
    {
        $user = $this->seedUser();

        $this->assertResourceDocumented(
            'AccountResource',
            (new AccountResource($user->accounts()->first()))->toArray(Request::create('/'))
        );
    }
}
