<?php

namespace App\Modules\Investment\Services;

use App\Exceptions\InsufficientBalanceException;
use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\BrokerageAccount;
use App\Modules\Investment\Models\ExecutionAllocation;
use App\Modules\Investment\Models\HoldingLot;
use App\Modules\Investment\Models\Instrument;
use App\Modules\Investment\Models\TradeExecution;
use App\Services\LedgerService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderService
{
    public function __construct(private LedgerService $ledger) {}

    /** Void an execution via compensating entry. Buy lots with sold qty cannot be voided. */
    public function void(string $userId, string $executionId): void
    {
        DB::transaction(function () use ($userId, $executionId) {
            $ex = TradeExecution::where('user_id', $userId)->lockForUpdate()->findOrFail($executionId);

            if ($ex->side === 'BUY') {
                $lot = $ex->holding_lot_id
                    ? HoldingLot::where('user_id', $userId)->lockForUpdate()->find($ex->holding_lot_id)
                    : null;
                if (!$lot) {
                    $lot = HoldingLot::where('user_id', $userId)
                        ->where('brokerage_account_id', $ex->brokerage_account_id)
                        ->where('instrument_id', $ex->instrument_id)
                        ->whereDate('trade_date', $ex->executed_at)
                        ->lockForUpdate()->get()
                        ->first(fn ($l) => abs((float) $l->qty - (float) $ex->qty) < 1e-9);
                }
                if (!$lot || $lot->trashed()) {
                    throw new \App\Exceptions\UnvoidableExecutionException('No matching open lot found for this purchase (lot may already be removed).');
                }
                if ($lot->openQty() < (float) $ex->qty - 1e-9) {
                    throw new \App\Exceptions\UnvoidableExecutionException('Cannot void: part of this lot was already sold. Void the sale(s) first.');
                }
                $liquid = Account::where('user_id', $userId)->lockForUpdate()->findOrFail($ex->account_id);
                $liquid->increment('balance', (float) $ex->net_amount);
                $this->ledgerTx($userId, $liquid->id, 'credit', (float) $ex->net_amount, "Void Buy {$ex->reference}", $ex->executed_at->format('Y-m-d'), $ex->reference . '-VOID');
                $lot->delete();
                $ex->delete();
            } else {
                $liquid = Account::where('user_id', $userId)->lockForUpdate()->findOrFail($ex->account_id);
                if ((float) $liquid->balance < (float) $ex->net_amount) {
                    throw new InsufficientBalanceException('Insufficient balance to void this sale.');
                }
                $liquid->decrement('balance', (float) $ex->net_amount);
                $this->ledgerTx($userId, $liquid->id, 'debit', (float) $ex->net_amount, "Void Sell {$ex->reference}", $ex->executed_at->format('Y-m-d'), $ex->reference . '-VOID');
                ExecutionAllocation::where('user_id', $userId)->where('trade_execution_id', $ex->id)->delete();
                $ex->delete();
            }
        });
    }

    private function ledgerTx(string $userId, string $accountId, string $type, float $amount, string $desc, string $date, string $ref): void
    {
        $tx = new \App\Modules\Transaction\Models\Transaction([
            'account_id' => $accountId, 'type' => $type, 'amount' => $amount,
            'description' => $desc, 'transaction_date' => $date, 'reference' => $ref,
        ]);
        $tx->user_id = $userId;
        $tx->save();
    }

    public function reference(array $p, string $userId, string $defaultSide = 'BUY'): string
    {
        return 'TR-' . substr(md5(implode('|', [
            $userId, $p['bo_id'] ?? $p['client_code'] ?? '', $p['executed_at'],
            strtoupper($p['symbol']), $p['qty'], $p['price'], strtoupper($p['side'] ?? $defaultSide),
        ])), 0, 24);
    }

    public function buy(string $userId, array $p): TradeExecution
    {
        return DB::transaction(function () use ($userId, $p) {
            $broker = BrokerageAccount::where('user_id', $userId)->findOrFail($p['brokerage_account_id']);
            $instrument = Instrument::where('user_id', $userId)
                ->where('symbol', strtoupper($p['symbol']))
                ->where('exchange', $p['exchange'] ?? 'DSE')
                ->firstOrFail();
            $liquid = Account::where('user_id', $userId)->lockForUpdate()->findOrFail($p['account_id']);

            $fees = FeeCalculator::forUser($userId, (float) $broker->fee_rate)
                ->netBuy((float) $p['qty'], (float) $p['price'], $p['trade_kind'] ?? 'regular');

            // Idempotency before balance check: retries must not re-validate funds.
            $ref = $p['reference'] ?? $this->reference($p, $userId);
            if (TradeExecution::where('user_id', $userId)->where('reference', $ref)->exists()) {
                return TradeExecution::where('user_id', $userId)->where('reference', $ref)->firstOrFail();
            }

            if ((float) $liquid->balance < $fees['net']) {
                throw new InsufficientBalanceException('Insufficient liquid balance for this purchase.');
            }

            $liquid->decrement('balance', $fees['net']);
            $tx = new \App\Modules\Transaction\Models\Transaction([
                'account_id' => $liquid->id, 'type' => 'debit', 'amount' => $fees['net'],
                'description' => "Buy {$instrument->symbol} {$p['qty']}@{$p['price']}",
                'transaction_date' => $p['executed_at'], 'reference' => $ref,
            ]);
            $tx->user_id = $userId;
            $tx->save();

            $lot = new HoldingLot([
                'brokerage_account_id' => $broker->id, 'instrument_id' => $instrument->id,
                'qty' => $p['qty'], 'unit_cost' => $fees['unit_cost'],
                'trade_date' => $p['executed_at'], 'status' => 'settled',
            ]);
            $lot->user_id = $userId;
            $lot->save();

            $ex = new TradeExecution([
                'brokerage_account_id' => $broker->id, 'instrument_id' => $instrument->id,
                'holding_lot_id' => $lot->id,
                'account_id' => $liquid->id, 'side' => 'BUY', 'trade_kind' => $p['trade_kind'] ?? 'regular',
                'qty' => $p['qty'], 'price' => $p['price'],
                'brokerage' => $fees['brokerage'], 'ait' => $fees['ait'], 'laga' => $fees['laga'],
                'net_amount' => $fees['net'], 'executed_at' => $p['executed_at'],
                'reference' => $ref, 'notes' => $p['notes'] ?? null,
            ]);
            $ex->user_id = $userId;
            $ex->save();

            return $ex;
        });
    }

    public function sell(string $userId, array $p): TradeExecution
    {
        return DB::transaction(function () use ($userId, $p) {
            $broker = BrokerageAccount::where('user_id', $userId)->findOrFail($p['brokerage_account_id']);
            $instrument = Instrument::where('user_id', $userId)
                ->where('symbol', strtoupper($p['symbol']))
                ->where('exchange', $p['exchange'] ?? 'DSE')
                ->firstOrFail();
            $liquid = Account::where('user_id', $userId)->lockForUpdate()->findOrFail($p['account_id']);

            // Idempotency first: a retried submit must return the original, never re-validate stock.
            $earlyRef = $p['reference'] ?? $this->reference($p, $userId, 'SELL');
            if (TradeExecution::where('user_id', $userId)->where('reference', $earlyRef)->exists()) {
                return TradeExecution::where('user_id', $userId)->where('reference', $earlyRef)->firstOrFail();
            }

            $lots = HoldingLot::where('user_id', $userId)
                ->where('brokerage_account_id', $broker->id)
                ->where('instrument_id', $instrument->id)
                ->lockForUpdate()->orderBy('trade_date')->orderBy('created_at')->get();

            $need = round((float) $p['qty'], 8);
            $avail = round($lots->sum(fn ($l) => $l->openQty()), 8);
            if ($need > $avail) {
                throw new \App\Exceptions\InsufficientLotQuantityException("Only {$avail} available, asked {$need}.");
            }

            $fees = FeeCalculator::forUser($userId, (float) $broker->fee_rate)
                ->netSell($need, (float) $p['price'], $p['trade_kind'] ?? 'regular');

            $ref = $p['reference'] ?? $earlyRef;

            $liquid->increment('balance', $fees['net']);
            $tx = new \App\Modules\Transaction\Models\Transaction([
                'account_id' => $liquid->id, 'type' => 'credit', 'amount' => $fees['net'],
                'description' => "Sell {$instrument->symbol} {$need}@{$p['price']}",
                'transaction_date' => $p['executed_at'], 'reference' => $ref,
            ]);
            $tx->user_id = $userId;
            $tx->save();

            $ex = new TradeExecution([
                'brokerage_account_id' => $broker->id, 'instrument_id' => $instrument->id,
                'account_id' => $liquid->id, 'side' => 'SELL', 'trade_kind' => $p['trade_kind'] ?? 'regular',
                'qty' => $need, 'price' => $p['price'],
                'brokerage' => $fees['brokerage'], 'ait' => $fees['ait'], 'laga' => $fees['laga'],
                'net_amount' => $fees['net'], 'executed_at' => $p['executed_at'],
                'reference' => $ref, 'notes' => $p['notes'] ?? null,
            ]);
            $ex->user_id = $userId;
            $ex->save();

            $left = $need;
            foreach ($lots as $lot) {
                if ($left <= 0) break;
                $open = $lot->openQty();
                if ($open <= 0) continue;
                $take = min($left, $open);
                $al = new ExecutionAllocation([
                    'trade_execution_id' => $ex->id, 'holding_lot_id' => $lot->id,
                    'qty' => $take, 'cost_sold' => round($take * (float) $lot->unit_cost, 2),
                ]);
                $al->user_id = $userId;
                $al->save();
                $left = round($left - $take, 8);
            }

            return $ex;
        });
    }
}
