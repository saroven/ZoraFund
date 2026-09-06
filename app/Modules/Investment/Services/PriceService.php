<?php

namespace App\Modules\Investment\Services;

use App\Modules\Investment\Models\Instrument;
use App\Modules\Investment\Models\PriceSnapshot;

class PriceService
{
    public function setManual(string $userId, string $symbol, string $exchange, float $close, string $date): PriceSnapshot
    {
        $inst = Instrument::where('user_id', $userId)->where('symbol', strtoupper($symbol))->where('exchange', $exchange)->firstOrFail();
        return PriceSnapshot::updateOrCreate(
            ['user_id' => $userId, 'instrument_id' => $inst->id, 'price_date' => $date],
            ['close' => $close, 'source' => 'manual']
        );
    }
}
