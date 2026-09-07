<?php

namespace App\Modules\Investment\Services;

use App\Modules\Investment\Models\DailyAccruedIncome;
use App\Modules\Investment\Models\FixedIncome;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;

class AccrualEngineService
{
    /**
     * Process daily interest accruals for all open fixed income and debt investments.
     */
    public function processDailyAccruals(?Carbon $targetDate = null): int
    {
        $date = $targetDate ? $targetDate->copy() : Carbon::today();
        $dateStr = $date->toDateString();
        $processedCount = 0;

        $openInvestments = FixedIncome::where('status', 'open')
            ->whereDate('start_date', '<=', $dateStr)
            ->get();

        foreach ($openInvestments as $item) {
            DB::transaction(function () use ($item, $date, $dateStr, &$processedCount) {
                $startDate = Carbon::parse($item->start_date);
                $maturityDate = Carbon::parse($item->maturity_date);

                $effDate = $date->gt($maturityDate) ? $maturityDate : $date;
                $daysElapsed = max(0, $startDate->diffInDays($effDate));

                $annualRateDecimal = (float) $item->rate / 100.0;
                $principal = (float) $item->principal;

                $dailyAmount = round(($principal * $annualRateDecimal) / 365.0, 4);
                $cumulativeAmount = round($dailyAmount * $daysElapsed, 4);

                DailyAccruedIncome::updateOrCreate(
                    [
                        'user_id' => $item->user_id,
                        'investment_type' => 'fixed_income',
                        'investment_id' => $item->id,
                        'accrued_date' => $dateStr,
                    ],
                    [
                        'daily_amount' => $dailyAmount,
                        'cumulative_amount' => $cumulativeAmount,
                    ]
                );

                $processedCount++;
            });
        }

        return $processedCount;
    }

    /**
     * Retrieve total accrued interest for a user across all active investments as of today.
     */
    public function getTotalAccruedInterestForUser(string $userId): float
    {
        $latestDates = DailyAccruedIncome::where('user_id', $userId)
            ->select('investment_id', DB::raw('MAX(accrued_date) as max_date'))
            ->groupBy('investment_id');

        return (float) DailyAccruedIncome::where('user_id', $userId)
            ->joinSub($latestDates, 'latest', function ($join) {
                $join->on('daily_accrued_incomes.investment_id', '=', 'latest.investment_id')
                    ->on('daily_accrued_incomes.accrued_date', '=', 'latest.max_date');
            })
            ->sum('daily_accrued_incomes.cumulative_amount');
    }
}
