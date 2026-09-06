<?php

namespace App\Modules\Investment\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\FixedIncome;
use Illuminate\Support\Facades\DB;

class FixedIncomeService
{
    public function open(string $userId, array $p): FixedIncome
    {
        return DB::transaction(function () use ($userId, $p) {
            $liquid = Account::where('user_id', $userId)->lockForUpdate()->findOrFail($p['account_id']);
            if ((float) $liquid->balance < (float) $p['principal']) {
                throw new \App\Exceptions\InsufficientBalanceException('Insufficient balance for fixed income.');
            }
            $liquid->decrement('balance', (float) $p['principal']);
            $m = new FixedIncome($p);
            $m->user_id = $userId;
            $m->save();
            return $m;
        });
    }

    public function mature(string $userId, string $id, string $accountId, float $penaltyRate = 0): FixedIncome
    {
        return DB::transaction(function () use ($userId, $id, $accountId, $penaltyRate) {
            $f = FixedIncome::where('user_id', $userId)->lockForUpdate()->findOrFail($id);
            $liquid = Account::where('user_id', $userId)->lockForUpdate()->findOrFail($accountId);
            $accrued = $f->accruedAsOf();
            $penalty = round($accrued * $penaltyRate, 2);
            $credit = round((float) $f->principal + $accrued - $penalty, 2);
            $liquid->increment('balance', $credit);
            $f->update(['status' => $penaltyRate > 0 ? 'broken' : 'matured']);
            return $f;
        });
    }
}
