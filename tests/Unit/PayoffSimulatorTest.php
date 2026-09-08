<?php

namespace Tests\Unit;

use App\Modules\Debt\Services\PayoffSimulatorService;
use Tests\TestCase;

class PayoffSimulatorTest extends TestCase
{
    private PayoffSimulatorService $simulator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->simulator = new PayoffSimulatorService;
    }

    private function debts(): array
    {
        return [
            ['id' => 'a', 'name' => 'Store Card', 'balance' => 4000.0, 'apr' => 5.0, 'minimum' => 100.0],
            ['id' => 'b', 'name' => 'Visa', 'balance' => 5000.0, 'apr' => 24.0, 'minimum' => 100.0],
            ['id' => 'c', 'name' => 'Personal Loan', 'balance' => 8000.0, 'apr' => 12.0, 'minimum' => 100.0],
        ];
    }

    public function test_snowball_targets_lowest_balance_first(): void
    {
        $result = $this->simulator->simulate($this->debts(), 500.0, PayoffSimulatorService::STRATEGY_SNOWBALL);

        $this->assertTrue($result['feasible']);
        $this->assertSame(['a', 'b', 'c'], array_column($result['payoff_order'], 'id'));
    }

    public function test_avalanche_targets_highest_apr_first(): void
    {
        $result = $this->simulator->simulate($this->debts(), 500.0, PayoffSimulatorService::STRATEGY_AVALANCHE);

        $this->assertTrue($result['feasible']);
        $this->assertSame(['b', 'c', 'a'], array_column($result['payoff_order'], 'id'));
    }

    public function test_avalanche_costs_no_more_interest_than_snowball(): void
    {
        $snowball = $this->simulator->simulate($this->debts(), 500.0, PayoffSimulatorService::STRATEGY_SNOWBALL);
        $avalanche = $this->simulator->simulate($this->debts(), 500.0, PayoffSimulatorService::STRATEGY_AVALANCHE);

        $this->assertLessThanOrEqual($snowball['total_interest'], $avalanche['total_interest']);
    }

    public function test_extra_payment_shortens_payoff(): void
    {
        $baseline = $this->simulator->simulate($this->debts(), 0.0, PayoffSimulatorService::STRATEGY_SNOWBALL);
        $accelerated = $this->simulator->simulate($this->debts(), 1000.0, PayoffSimulatorService::STRATEGY_SNOWBALL);

        $this->assertTrue($baseline['feasible']);
        $this->assertLessThan($baseline['months'], $accelerated['months']);
        $this->assertLessThan($baseline['total_interest'], $accelerated['total_interest']);
    }

    public function test_zero_budget_is_infeasible(): void
    {
        $debts = [
            ['id' => 'a', 'name' => 'Visa', 'balance' => 5000.0, 'apr' => 18.0, 'minimum' => 0.0],
        ];

        $result = $this->simulator->simulate($debts, 0.0, PayoffSimulatorService::STRATEGY_SNOWBALL);

        $this->assertFalse($result['feasible']);
        $this->assertSame(0, $result['months']);
    }

    public function test_negative_amortisation_is_infeasible(): void
    {
        // 24% APR on 10000 accrues ~200/mo; a 50 minimum never covers interest.
        $debts = [
            ['id' => 'a', 'name' => 'Visa', 'balance' => 10000.0, 'apr' => 24.0, 'minimum' => 50.0],
        ];

        $result = $this->simulator->simulate($debts, 0.0, PayoffSimulatorService::STRATEGY_AVALANCHE);

        $this->assertFalse($result['feasible']);
    }

    public function test_single_interest_free_debt(): void
    {
        $debts = [
            ['id' => 'a', 'name' => 'Friend Loan', 'balance' => 10000.0, 'apr' => 0.0, 'minimum' => 1000.0],
        ];

        $result = $this->simulator->simulate($debts, 0.0, PayoffSimulatorService::STRATEGY_SNOWBALL);

        $this->assertTrue($result['feasible']);
        $this->assertSame(10, $result['months']);
        $this->assertSame(0.0, $result['total_interest']);
        $this->assertCount(11, $result['series']);
    }

    public function test_no_balances_returns_zero_month_plan(): void
    {
        $result = $this->simulator->simulate([], 500.0, PayoffSimulatorService::STRATEGY_SNOWBALL);

        $this->assertTrue($result['feasible']);
        $this->assertSame(0, $result['months']);
        $this->assertSame([], $result['payoff_order']);
    }
}
