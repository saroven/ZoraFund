<?php

namespace App\Modules\Investment\Services;

use Carbon\Carbon;
use InvalidArgumentException;

class BondCalculatorService
{
    public const BASIS_30_360 = 0;
    public const BASIS_ACTUAL_ACTUAL = 1;
    public const BASIS_ACTUAL_360 = 2;
    public const BASIS_ACTUAL_365 = 3;

    /**
     * Calculate clean price per 100 face value given yield and coupon details.
     */
    public function calculateCleanPrice(
        Carbon|string $settlement,
        Carbon|string $maturity,
        float $couponRate,
        float $yield,
        float $redemption = 100.0,
        int $frequency = 2,
        int $basis = self::BASIS_ACTUAL_ACTUAL
    ): float {
        if ($couponRate < 0 || $yield < 0 || $redemption <= 0 || ! in_array($frequency, [1, 2, 4], true)) {
            throw new InvalidArgumentException('Invalid bond calculation parameters');
        }

        $settlementDate = $settlement instanceof Carbon ? $settlement : Carbon::parse($settlement);
        $maturityDate = $maturity instanceof Carbon ? $maturity : Carbon::parse($maturity);

        if ($settlementDate->gte($maturityDate)) {
            throw new InvalidArgumentException('Settlement date must be prior to maturity date');
        }

        $couponAmount = ($couponRate / 100 * $redemption) / $frequency;
        $discountRate = ($yield / 100) / $frequency;

        $couponDates = $this->generateCouponSchedule($maturityDate, $frequency, $settlementDate);

        $lastCouponDate = null;
        $nextCouponDate = null;

        foreach ($couponDates as $d) {
            if ($d->lte($settlementDate)) {
                $lastCouponDate = $d;
            } elseif ($d->gt($settlementDate) && ! $nextCouponDate) {
                $nextCouponDate = $d;
                break;
            }
        }

        if (! $lastCouponDate || ! $nextCouponDate) {
            $lastCouponDate = $settlementDate->copy()->subMonths(12 / $frequency);
            $nextCouponDate = $settlementDate->copy()->addMonths(12 / $frequency);
        }

        $daysAccrued = $this->countDays($lastCouponDate, $settlementDate, $basis);
        $daysInPeriod = $this->countDays($lastCouponDate, $nextCouponDate, $basis);

        $accruedFraction = $daysInPeriod > 0 ? $daysAccrued / $daysInPeriod : 0;
        $accruedInterest = $couponAmount * $accruedFraction;

        $remainingCoupons = array_filter($couponDates, fn ($d) => $d->gt($settlementDate) && $d->lte($maturityDate));

        $pvCoupons = 0.0;
        $periodIndex = 1;

        foreach ($remainingCoupons as $couponDate) {
            $periodFraction = $periodIndex - $accruedFraction;
            $pvCoupons += $couponAmount / pow(1 + $discountRate, $periodFraction);
            $periodIndex++;
        }

        $pvRedemption = $redemption / pow(1 + $discountRate, count($remainingCoupons) - $accruedFraction);

        $dirtyPrice = $pvCoupons + $pvRedemption;

        return round($dirtyPrice - $accruedInterest, 4);
    }

    /**
     * Calculate accrued interest per 100 face value.
     */
    public function calculateAccruedInterest(
        Carbon|string $lastCouponDate,
        Carbon|string $settlementDate,
        Carbon|string $nextCouponDate,
        float $couponRate,
        float $faceValue = 100.0,
        int $frequency = 2,
        int $basis = self::BASIS_ACTUAL_ACTUAL
    ): float {
        $last = $lastCouponDate instanceof Carbon ? $lastCouponDate : Carbon::parse($lastCouponDate);
        $settle = $settlementDate instanceof Carbon ? $settlementDate : Carbon::parse($settlementDate);
        $next = $nextCouponDate instanceof Carbon ? $nextCouponDate : Carbon::parse($nextCouponDate);

        $couponAmount = ($couponRate / 100 * $faceValue) / $frequency;
        $daysAccrued = $this->countDays($last, $settle, $basis);
        $daysInPeriod = $this->countDays($last, $next, $basis);

        if ($daysInPeriod <= 0) {
            return 0.0;
        }

        return round($couponAmount * ($daysAccrued / $daysInPeriod), 4);
    }

    private function generateCouponSchedule(Carbon $maturity, int $frequency, Carbon $settlement): array
    {
        $dates = [];
        $intervalMonths = (int) (12 / $frequency);
        $curr = $maturity->copy();

        while ($curr->gt($settlement)) {
            $dates[] = $curr->copy();
            $curr->subMonths($intervalMonths);
        }

        $dates[] = $curr->copy();

        return array_reverse($dates);
    }

    private function countDays(Carbon $start, Carbon $end, int $basis): int
    {
        if ($basis === self::BASIS_30_360) {
            $d1 = min($start->day, 30);
            $d2 = ($end->day === 31 && $d1 >= 30) ? 30 : $end->day;

            return 360 * ($end->year - $start->year) + 30 * ($end->month - $start->month) + ($d2 - $d1);
        }

        return (int) $start->diffInDays($end);
    }
}
