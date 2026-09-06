<?php

namespace App\Modules\Investment\Services;

use App\Modules\Investment\Models\HoldingLot;
use App\Modules\Investment\Models\Instrument;
use App\Modules\Investment\Models\IpoApplication;
use Illuminate\Support\Facades\DB;

class IpoService
{
    public function apply(string $userId, array $p): IpoApplication
    {
        $m = new IpoApplication([
            'instrument_id' => $p['instrument_id'],
            'brokerage_account_id' => $p['brokerage_account_id'],
            'amount_blocked' => $p['amount_blocked'], 'status' => 'applied',
        ]);
        $m->user_id = $userId;
        $m->save();
        return $m;
    }

    public function allot(string $userId, string $id, float $qty, float $offerPrice): HoldingLot
    {
        return DB::transaction(function () use ($userId, $id, $qty, $offerPrice) {
            $app = IpoApplication::where('user_id', $userId)->findOrFail($id);
            $lot = new HoldingLot([
                'brokerage_account_id' => $app->brokerage_account_id,
                'instrument_id' => $app->instrument_id,
                'qty' => $qty, 'unit_cost' => $offerPrice,
                'trade_date' => now()->toDateString(), 'status' => 'settled',
            ]);
            $lot->user_id = $userId;
            $lot->save();
            $app->update(['status' => 'allotted']);
            return $lot;
        });
    }

    public function refund(string $userId, string $id): IpoApplication
    {
        $app = IpoApplication::where('user_id', $userId)->findOrFail($id);
        $app->update(['status' => 'refunded']);
        return $app;
    }
}
