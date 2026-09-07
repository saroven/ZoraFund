<?php

namespace Tests\Unit;

use App\Modules\Investment\Services\XirrCalculatorService;
use Carbon\Carbon;
use PHPUnit\Framework\TestCase;

class XirrCalculatorServiceTest extends TestCase
{
    private XirrCalculatorService $xirr;

    protected function setUp(): void
    {
        parent::setUp();
        $this->xirr = new XirrCalculatorService();
    }

    public function test_xirr_for_simple_annual_growth(): void
    {
        $cashFlows = [
            ['date' => '2025-01-01', 'amount' => -10000.0],
            ['date' => '2026-01-01', 'amount' => 11000.0], // Exactly 365 days = 10.0% annualized return
        ];

        $return = $this->xirr->calculate($cashFlows);
        $this->assertEquals(10.0, $return);
    }

    public function test_xirr_for_multiple_cash_flows(): void
    {
        $cashFlows = [
            ['date' => '2024-01-01', 'amount' => -10000.0],
            ['date' => '2024-07-01', 'amount' => -5000.0],
            ['date' => '2025-01-01', 'amount' => 16500.0],
        ];

        $return = $this->xirr->calculate($cashFlows);
        $this->assertGreaterThan(5.0, $return);
        $this->assertLessThan(20.0, $return);
    }

    public function test_xirr_returns_zero_when_no_valid_cash_flows(): void
    {
        $this->assertEquals(0.0, $this->xirr->calculate([]));
        $this->assertEquals(0.0, $this->xirr->calculate([['date' => '2025-01-01', 'amount' => -1000]]));
    }

    public function test_xirr_mid_year_start_annualizes_correctly(): void
    {
        // 5% gain in 6 months (183 days) annualizes to ~10.25%
        $cashFlows = [
            ['date' => '2025-07-01', 'amount' => -10000.0],
            ['date' => '2025-12-31', 'amount' => 10500.0],
        ];

        $return = $this->xirr->calculate($cashFlows);
        $this->assertGreaterThan(9.5, $return);
        $this->assertLessThan(11.0, $return);
        $this->assertEquals(10.22, $return);
    }

    public function test_xirr_mid_year_to_next_year_mid(): void
    {
        // 10% gain over 1 full year from July 1, 2025 to July 1, 2026 (365 days)
        $cashFlows = [
            ['date' => '2025-07-01', 'amount' => -10000.0],
            ['date' => '2026-07-01', 'amount' => 11000.0],
        ];

        $return = $this->xirr->calculate($cashFlows);
        $this->assertEquals(10.0, $return);
    }
}
