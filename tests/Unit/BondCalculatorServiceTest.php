<?php

namespace Tests\Unit;

use App\Modules\Investment\Services\BondCalculatorService;
use Carbon\Carbon;
use PHPUnit\Framework\TestCase;

class BondCalculatorServiceTest extends TestCase
{
    private BondCalculatorService $calculator;

    protected function setUp(): void
    {
        parent::setUp();
        $this->calculator = new BondCalculatorService();
    }

    public function test_calculate_accrued_interest_mid_period(): void
    {
        $lastCoupon = '2025-01-01';
        $settlement = '2025-04-01'; // 90 days accrued
        $nextCoupon = '2025-07-01'; // 181 days total in period
        $couponRate = 10.0; // 10% annual = 5.0 per semi-annual period

        $accrued = $this->calculator->calculateAccruedInterest(
            $lastCoupon, $settlement, $nextCoupon, $couponRate, 100.0, 2, BondCalculatorService::BASIS_ACTUAL_ACTUAL
        );

        $this->assertGreaterThan(0, $accrued);
        $this->assertLessThan(5.0, $accrued);
        $this->assertEquals(2.4862, $accrued);
    }

    public function test_calculate_clean_price(): void
    {
        $settlement = Carbon::parse('2025-01-01');
        $maturity = Carbon::parse('2030-01-01');
        $couponRate = 8.0;
        $yield = 8.0; // At par, clean price should be ~100.00

        $price = $this->calculator->calculateCleanPrice(
            $settlement, $maturity, $couponRate, $yield, 100.0, 2, BondCalculatorService::BASIS_ACTUAL_ACTUAL
        );

        $this->assertEquals(100.0, $price);
    }
}
