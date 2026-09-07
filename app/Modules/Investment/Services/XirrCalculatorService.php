<?php

namespace App\Modules\Investment\Services;

use Carbon\Carbon;
use InvalidArgumentException;

class XirrCalculatorService
{
    private const MAX_ITERATIONS = 100;
    private const TOLERANCE = 1e-7;

    /**
     * Calculate Extended Internal Rate of Return (XIRR) as a percentage.
     *
     * @param array<int, array{date: Carbon|string, amount: float}> $cashFlows
     * @param float $guess Initial rate guess (e.g., 0.1 for 10%)
     * @return float Annualized percentage return (e.g., 14.5 for 14.5%)
     */
    public function calculate(array $cashFlows, float $guess = 0.1): float
    {
        if (count($cashFlows) < 2) {
            return 0.0;
        }

        // Standardize & sort cash flows chronologically
        $normalized = [];
        $hasPositive = false;
        $hasNegative = false;

        foreach ($cashFlows as $cf) {
            $amount = (float) $cf['amount'];
            if (abs($amount) < 1e-6) {
                continue;
            }

            $date = $cf['date'] instanceof Carbon ? $cf['date'] : Carbon::parse($cf['date']);
            $normalized[] = [
                'date' => $date,
                'amount' => $amount,
            ];

            if ($amount > 0) $hasPositive = true;
            if ($amount < 0) $hasNegative = true;
        }

        if (! $hasPositive || ! $hasNegative || count($normalized) < 2) {
            return 0.0;
        }

        usort($normalized, fn ($a, $b) => $a['date']->timestamp <=> $b['date']->timestamp);
        $d1 = $normalized[0]['date'];

        $r = $guess;

        for ($i = 0; $i < self::MAX_ITERATIONS; $i++) {
            $npv = 0.0;
            $df = 0.0;

            foreach ($normalized as $cf) {
                $t = $d1->diffInDays($cf['date']) / 365.0;
                $amount = $cf['amount'];

                $denom = pow(1.0 + $r, $t);
                if (abs($denom) < 1e-12) {
                    break;
                }

                $npv += $amount / $denom;
                $df -= ($t * $amount) / pow(1.0 + $r, $t + 1.0);
            }

            if (abs($npv) < self::TOLERANCE) {
                return round($r * 100.0, 2);
            }

            if (abs($df) < 1e-12) {
                break;
            }

            $nextR = $r - ($npv / $df);

            if (abs($nextR - $r) < self::TOLERANCE) {
                return round($nextR * 100.0, 2);
            }

            // Bound r to avoid negative domain errors (-100% boundary)
            $r = max(-0.999, $nextR);
        }

        return round($r * 100.0, 2);
    }
}
