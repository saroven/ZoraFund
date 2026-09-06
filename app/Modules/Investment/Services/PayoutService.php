<?php

namespace App\Modules\Investment\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\BrokerageAccount;
use App\Modules\Investment\Models\CorporateAction;
use App\Modules\Investment\Models\HoldingLot;
use App\Modules\Investment\Models\IncomePayout;
use App\Modules\Investment\Models\Instrument;
use Illuminate\Support\Facades\DB;

class PayoutService
{
    public function applyCash(string $userId, string $actionId, string $accountId, float $tdsRate = 0): IncomePayout
    {
        return DB::transaction(function () use ($userId, $actionId, $accountId, $tdsRate) {
            $action = CorporateAction::where('user_id', $userId)->findOrFail($actionId);
            $liquid = Account::where('user_id', $userId)->lockForUpdate()->findOrFail($accountId);

            $qty = (float) HoldingLot::where('user_id', $userId)
                ->where('instrument_id', $action->instrument_id)->get()
                ->sum(fn ($l) => $l->openQty());

            $gross = round($qty * (float) $action->cash_per_share, 2);
            $tds = round($gross * $tdsRate, 2);
            $net = round($gross - $tds, 2);

            $liquid->increment('balance', $net);
            $tx = new \App\Modules\Transaction\Models\Transaction([
                'account_id' => $liquid->id, 'type' => 'credit', 'amount' => $net,
                'description' => "Dividend {$action->id}", 'transaction_date' => now()->toDateString(),
            ]);
            $tx->user_id = $userId;
            $tx->save();

            $p = new IncomePayout([
                'corporate_action_id' => $action->id, 'account_id' => $liquid->id,
                'gross' => $gross, 'tds' => $tds, 'net' => $net,
            ]);
            $p->user_id = $userId;
            $p->save();

            $action->update(['status' => 'applied']);
            return $p;
        });
    }

    public function applyStock(string $userId, string $actionId, string $brokerageAccountId): HoldingLot
    {
        return DB::transaction(function () use ($userId, $actionId, $brokerageAccountId) {
            $action = CorporateAction::where('user_id', $userId)->findOrFail($actionId);
            $broker = BrokerageAccount::where('user_id', $userId)->findOrFail($brokerageAccountId);

            $qty = (float) HoldingLot::where('user_id', $userId)
                ->where('instrument_id', $action->instrument_id)->get()
                ->sum(fn ($l) => $l->openQty());

            $bonus = round($qty * (float) $action->ratio, 8);
            $lot = new HoldingLot([
                'brokerage_account_id' => $broker->id, 'instrument_id' => $action->instrument_id,
                'qty' => $bonus, 'unit_cost' => 0, 'trade_date' => now()->toDateString(), 'status' => 'settled',
            ]);
            $lot->user_id = $userId;
            $lot->save();

            $action->update(['status' => 'applied']);
            return $lot;
        });
    }
}
