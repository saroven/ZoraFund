<?php

namespace App\Modules\Debt\Services;

use Carbon\Carbon;

/**
 * Pure payoff-strategy simulator. No database writes: given a set of
 * liabilities and a fixed extra monthly budget, it projects month-by-month
 * amortisation for the snowball (lowest balance first) and avalanche
 * (highest APR first) strategies.
 *
 * Debt shape: ['id' => string, 'name' => string, 'balance' => float, 'apr' => float, 'minimum' => float]
 */
class PayoffSimulatorService
{
    private const MAX_MONTHS = 600;

    public const STRATEGY_SNOWBALL = 'snowball';

    public const STRATEGY_AVALANCHE = 'avalanche';

    public function simulate(array $debts, float $extraMonthly, string $strategy): array
    {
        $debts = array_values(array_filter(
            array_map(fn ($d) => [
                'id' => (string) ($d['id'] ?? ''),
                'name' => (string) ($d['name'] ?? 'Liability'),
                'balance' => round(max(0, (float) ($d['balance'] ?? 0)), 2),
                'apr' => max(0, (float) ($d['apr'] ?? 0)),
                'minimum' => round(max(0, (float) ($d['minimum'] ?? 0)), 2),
            ], $debts),
            fn ($d) => $d['balance'] > 0,
        ));

        $startingTotal = round(array_sum(array_column($debts, 'balance')), 2);

        if ($startingTotal <= 0) {
            return $this->result($strategy, true, 0, 0.0, $startingTotal, [], [['month' => 0, 'balance' => 0.0]], $extraMonthly);
        }

        usort($debts, $strategy === self::STRATEGY_AVALANCHE
            ? fn ($a, $b) => [$b['apr'], $a['balance']] <=> [$a['apr'], $b['balance']]
            : fn ($a, $b) => [$a['balance'], $b['apr']] <=> [$b['balance'], $a['apr']]);

        $monthlyBudget = round(array_sum(array_column($debts, 'minimum')) + max(0, $extraMonthly), 2);

        if ($monthlyBudget <= 0) {
            return $this->result($strategy, false, 0, 0.0, $startingTotal, [], [['month' => 0, 'balance' => $startingTotal]], $extraMonthly);
        }

        $balances = [];
        $interestPaid = [];
        foreach ($debts as $d) {
            $balances[$d['id']] = $d['balance'];
            $interestPaid[$d['id']] = 0.0;
        }

        $totalInterest = 0.0;
        $payoffMonth = [];
        $series = [['month' => 0, 'balance' => $startingTotal]];
        $feasible = false;
        $months = 0;

        for ($month = 1; $month <= self::MAX_MONTHS; $month++) {
            $openingTotal = round(array_sum($balances), 2);

            // 1. Accrue monthly interest on every unpaid balance.
            foreach ($debts as $d) {
                $id = $d['id'];
                if ($balances[$id] <= 0) {
                    continue;
                }
                $interest = round($balances[$id] * $d['apr'] / 1200, 2);
                $balances[$id] = round($balances[$id] + $interest, 2);
                $interestPaid[$id] = round($interestPaid[$id] + $interest, 2);
                $totalInterest = round($totalInterest + $interest, 2);
            }

            // 2. Pay minimums on all unpaid debts, then throw the
            // remainder (extra + freed minimums) at the target debt.
            $remaining = $monthlyBudget;
            foreach ($debts as $d) {
                $id = $d['id'];
                if ($balances[$id] <= 0) {
                    continue;
                }
                $pay = min($balances[$id], $d['minimum'], $remaining);
                $balances[$id] = round($balances[$id] - $pay, 2);
                $remaining = round($remaining - $pay, 2);
            }
            foreach ($debts as $d) {
                $id = $d['id'];
                if ($balances[$id] <= 0 || $remaining <= 0) {
                    continue;
                }
                $pay = min($balances[$id], $remaining);
                $balances[$id] = round(max(0, $balances[$id] - $pay), 2);
                $remaining = round($remaining - $pay, 2);
                break;
            }

            $closingTotal = round(array_sum($balances), 2);
            foreach ($debts as $d) {
                if ($balances[$d['id']] <= 0.005 && ! isset($payoffMonth[$d['id']])) {
                    $balances[$d['id']] = 0.0;
                    $payoffMonth[$d['id']] = $month;
                }
            }

            $months = $month;
            $series[] = ['month' => $month, 'balance' => round(array_sum($balances), 2)];

            if (array_sum($balances) <= 0.005) {
                $feasible = true;
                break;
            }

            // Negative amortisation: payments cannot cover interest.
            if ($closingTotal >= $openingTotal) {
                break;
            }
        }

        $order = [];
        foreach ($debts as $d) {
            $order[] = [
                'id' => $d['id'],
                'name' => $d['name'],
                'payoff_month' => $payoffMonth[$d['id']] ?? null,
                'interest_paid' => $interestPaid[$d['id']],
            ];
        }
        usort($order, fn ($a, $b) => ($a['payoff_month'] ?? PHP_INT_MAX) <=> ($b['payoff_month'] ?? PHP_INT_MAX));

        return $this->result($strategy, $feasible, $months, $totalInterest, $startingTotal, $order, $series, $extraMonthly);
    }

    private function result(
        string $strategy,
        bool $feasible,
        int $months,
        float $totalInterest,
        float $startingTotal,
        array $order,
        array $series,
        float $extraMonthly,
    ): array {
        return [
            'strategy' => $strategy,
            'feasible' => $feasible,
            'months' => $months,
            'debt_free_date' => $feasible && $months > 0
                ? Carbon::now()->addMonths($months)->format('M Y')
                : null,
            'total_interest' => round($totalInterest, 2),
            'total_paid' => round($startingTotal + $totalInterest, 2),
            'starting_total' => $startingTotal,
            'extra_monthly' => round(max(0, $extraMonthly), 2),
            'payoff_order' => $order,
            'series' => $series,
        ];
    }
}
