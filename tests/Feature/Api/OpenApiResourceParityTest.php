<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Debt\Models\Debt;
use App\Modules\Debt\Resources\V1\DebtResource;
use App\Services\OpenApi\OpenApiSpecBuilder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Tests\TestCase;

/**
 * Guards against spec drift: every key a resource actually returns
 * must be documented in the OpenAPI components.
 */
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
            fn ($v) => ! $v instanceof \Illuminate\Http\Resources\MissingValue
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
}
