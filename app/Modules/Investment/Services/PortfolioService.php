<?php

namespace App\Modules\Investment\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\BrokerageAccount;
use App\Modules\Investment\Models\ExecutionAllocation;
use App\Modules\Investment\Models\FixedIncome;
use App\Modules\Investment\Models\HoldingLot;
use App\Modules\Investment\Models\IncomePayout;
use App\Modules\Investment\Models\Instrument;
use App\Modules\Investment\Models\MarketConfig;
use App\Modules\Investment\Models\PriceSnapshot;
use App\Modules\Investment\Models\TradeExecution;

class PortfolioService
{
    public function getOverview(string $userId): array
    {
        $lots = HoldingLot::where('user_id', $userId)->get();
        $trades = TradeExecution::where('user_id', $userId)->orderByDesc('executed_at')->limit(100)->get();
        $instruments = Instrument::where('user_id', $userId)->orderBy('symbol')->get();
        $prices = PriceSnapshot::where('user_id', $userId)
            ->orderByDesc('price_date')->get()
            ->groupBy('instrument_id');

        $grouped = $instruments->map(function ($inst) use ($lots, $prices) {
            $ilots = $lots->where('instrument_id', $inst->id);
            $open = round($ilots->sum(fn ($l) => $l->openQty()), 8);
            $cost = round($ilots->sum(fn ($l) => $l->openQty() * (float) $l->unit_cost), 2);
            $px = ($prices[$inst->id][0]->close ?? null);
            $px = $px !== null ? (float) $px : ($open > 0 ? round($cost / $open, 8) : 0);
            $val = round($open * $px, 2);

            return [
                'instrument_id' => $inst->id,
                'symbol' => $inst->symbol,
                'exchange' => $inst->exchange,
                'category' => $inst->category,
                'sector' => $inst->sector,
                'is_z' => $inst->category === 'Z',
                'qty' => $open,
                'avg_cost' => $open > 0 ? round($cost / $open, 8) : 0,
                'price' => $px,
                'cost' => $cost,
                'value' => $val,
                'gain' => round($val - $cost, 2),
                'gain_pct' => $cost > 0 ? round(($val - $cost) / $cost * 100, 2) : 0,
                'lot_count' => $ilots->count(),
            ];
        })->filter(fn ($h) => $h['qty'] > 0)->values();

        $alloc = ['DSE' => 0.0, 'CSE' => 0.0, 'NAV' => 0.0, 'BANK' => 0.0];
        foreach ($grouped as $h) {
            $alloc[$h['exchange']] = round(($alloc[$h['exchange']] ?? 0) + $h['value'], 2);
        }

        $realizedYtd = $this->summary($userId)['realized'] ?? 0;

        return [
            'accounts' => BrokerageAccount::where('user_id', $userId)->get(),
            'liquidAccounts' => Account::where('user_id', $userId)
                ->whereIn('type', ['bank', 'wallet', 'cash'])->get(),
            'lots' => $lots,
            'trades' => $trades,
            'summary' => $this->summary($userId),
            'holdings' => $grouped,
            'instruments' => $instruments,
            'allocation' => $alloc,
            'marketConfig' => MarketConfig::forUser($userId),
            'cgt' => [
                'exempt_limit' => 5000000,
                'realized_ytd' => $realizedYtd,
                'taxable' => max(0, $realizedYtd - 5000000),
            ],
        ];
    }

    public function getAccount(string $userId, string $brokerageAccountId): array
    {
        $lots = HoldingLot::where('user_id', $userId)
            ->where('brokerage_account_id', $brokerageAccountId)->get();
        $trades = TradeExecution::where('user_id', $userId)
            ->where('brokerage_account_id', $brokerageAccountId)
            ->orderByDesc('executed_at')->limit(100)->get();

        $invested = 0.0;
        $market = 0.0;
        foreach ($lots as $lot) {
            $open = $lot->openQty();
            if ($open <= 0) {
                continue;
            }
            $invested += round($open * (float) $lot->unit_cost, 2);
            $snap = PriceSnapshot::where('user_id', $userId)
                ->where('instrument_id', $lot->instrument_id)
                ->orderByDesc('price_date')->first();
            $px = $snap ? (float) $snap->close : (float) $lot->unit_cost;
            $market += round($open * $px, 2);
        }

        return [
            'lots' => $lots,
            'trades' => $trades,
            'summary' => [
                'invested' => round($invested, 2),
                'market_value' => round($market, 2),
                'unrealized' => round($market - $invested, 2),
            ],
        ];
    }

    public function summary(string $userId): array
    {
        $lots = HoldingLot::where('user_id', $userId)->with('allocations')->get();
        $invested = 0.0;
        $market = 0.0;
        foreach ($lots as $lot) {
            $open = $lot->openQty();
            if ($open <= 0) {
                continue;
            }
            $invested += round($open * (float) $lot->unit_cost, 2);
            $px = $this->latestPrice($userId, $lot->instrument_id, (float) $lot->unit_cost);
            $market += round($open * $px, 2);
        }
        $soldCost = (float) ExecutionAllocation::where('user_id', $userId)->sum('cost_sold');
        $sellNet = (float) TradeExecution::where('user_id', $userId)->where('side', 'SELL')->sum('net_amount');
        $realized = round($sellNet - $soldCost, 2);
        $unrealized = round($market - $invested, 2);
        $income = (float) IncomePayout::where('user_id', $userId)->sum('net');
        $fixed = FixedIncome::where('user_id', $userId)->where('status', 'open')->get()
            ->sum(fn ($f) => (float) $f->principal + $f->accruedAsOf());

        $xirrPct = $this->calculateUserPortfolioXirr($userId, $market, $fixed);

        return [
            'invested' => round($invested, 2),
            'market_value' => round($market, 2),
            'unrealized' => $unrealized,
            'realized' => $realized,
            'income' => round($income, 2),
            'fixed_with_accrued' => round($fixed, 2),
            'total_gain' => round($unrealized + $realized + $income, 2),
            'roi_pct' => $invested > 0 ? round($unrealized / $invested * 100, 2) : 0,
            'xirr_pct' => $xirrPct,
        ];
    }

    public function calculateUserPortfolioXirr(string $userId, float $currentMarketValue = 0.0, float $currentFixedValue = 0.0): float
    {
        $cashFlows = [];

        // Buys & Sells
        $trades = TradeExecution::where('user_id', $userId)->get();
        foreach ($trades as $t) {
            $amt = (float) $t->net_amount;
            $cashFlows[] = [
                'date' => $t->executed_at,
                'amount' => $t->side === 'BUY' ? -$amt : $amt,
            ];
        }

        // Dividend Income
        $payouts = IncomePayout::where('user_id', $userId)->get();
        foreach ($payouts as $p) {
            $cashFlows[] = [
                'date' => $p->created_at,
                'amount' => (float) $p->net,
            ];
        }

        // Fixed Income / FDRs
        $fixedItems = FixedIncome::where('user_id', $userId)->get();
        foreach ($fixedItems as $f) {
            $cashFlows[] = [
                'date' => $f->start_date,
                'amount' => -(float) $f->principal,
            ];
            if ($f->status !== 'open') {
                $cashFlows[] = [
                    'date' => $f->updated_at,
                    'amount' => (float) $f->principal + $f->accruedAsOf(),
                ];
            }
        }

        // Terminal value as of today
        $terminalValue = $currentMarketValue + $currentFixedValue;
        if ($terminalValue > 0) {
            $cashFlows[] = [
                'date' => \Carbon\Carbon::today(),
                'amount' => $terminalValue,
            ];
        }

        return app(XirrCalculatorService::class)->calculate($cashFlows);
    }

    private function latestPrice(string $userId, string $instrumentId, float $fallback): float
    {
        $s = PriceSnapshot::where('user_id', $userId)->where('instrument_id', $instrumentId)
            ->orderByDesc('price_date')->first();

        return $s ? (float) $s->close : $fallback;
    }
}
