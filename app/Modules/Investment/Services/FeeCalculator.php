<?php

namespace App\Modules\Investment\Services;

use App\Modules\Investment\Models\MarketConfig;

class FeeCalculator
{
    public function __construct(private MarketConfig $config, private float $brokerRate) {}

    public static function forUser(string $userId, float $brokerRate): self
    {
        return new self(MarketConfig::forUser($userId), $brokerRate);
    }

    public function quote(float $qty, float $price, string $kind = 'regular'): array
    {
        $turnover = round($qty * $price, 2);
        $brokerage = round($turnover * $this->brokerRate, 2);
        if ($kind === 'bond') {
            $laga = round((float) $this->config->bond_fee_flat, 2);
        } elseif ($kind === 'block') {
            $laga = round($turnover * (float) $this->config->laga_block_rate, 2);
        } else {
            $laga = round($turnover * (float) $this->config->laga_rate, 2);
        }
        $ait = round($turnover * (float) $this->config->ait_rate, 2);

        return compact('turnover', 'brokerage', 'ait', 'laga');
    }

    public function netBuy(float $qty, float $price, string $kind = 'regular'): array
    {
        $f = $this->quote($qty, $price, $kind);
        $f['net'] = round($f['turnover'] + $f['brokerage'] + $f['ait'] + $f['laga'], 2);
        $f['unit_cost'] = $qty > 0 ? round($f['net'] / $qty, 8) : 0;
        return $f;
    }

    public function netSell(float $qty, float $price, string $kind = 'regular'): array
    {
        $f = $this->quote($qty, $price, $kind);
        $f['net'] = round($f['turnover'] - $f['brokerage'] - $f['ait'] - $f['laga'], 2);
        return $f;
    }

    public function breakeven(float $buyPrice, string $kind = 'regular'): float
    {
        $buyFee = $this->brokerRate + (float) $this->config->ait_rate + (float) $this->config->laga_rate;
        $sellFee = $buyFee;
        if ($sellFee >= 1) return round($buyPrice, 2);
        return round($buyPrice * (1 + $buyFee) / (1 - $sellFee), 2);
    }
}
