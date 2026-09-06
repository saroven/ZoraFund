<?php

namespace App\Modules\Investment\Services;

use App\Exceptions\InsufficientBalanceException;
use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\Investment;
use App\Services\LedgerService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class InvestmentService
{
    public function __construct(
        private LedgerService $ledgerService
    ) {}

    public function getAll(): Collection
    {
        return Investment::orderBy('created_at', 'desc')->get();
    }

    public function getTrashed(): Collection
    {
        return Investment::onlyTrashed()->orderBy('deleted_at', 'desc')->get();
    }

    public function create(array $data): Investment
    {
        $quantity = (float) ($data['quantity'] ?? 1);
        $buyPrice = (float) ($data['buy_price'] ?? 0);
        $currentPrice = (float) ($data['current_price'] ?? $buyPrice);

        $totalInvested = round($quantity * $buyPrice, 2);
        $currentValue = round($quantity * $currentPrice, 2);

        $data['total_invested'] = $totalInvested;
        $data['current_value'] = $currentValue;

        return DB::transaction(function () use ($data, $totalInvested) {
            $userId = auth()->id();

            if (!empty($data['account_id'])) {
                $account = Account::where('user_id', $userId)
                    ->whereKey($data['account_id'])
                    ->lockForUpdate()
                    ->firstOrFail();

                if ((float) $account->balance < $totalInvested) {
                    throw new InsufficientBalanceException('Insufficient liquid account balance for this purchase.');
                }

                $this->ledgerService->recordInvestmentPurchase($account, $data['name'], $totalInvested, $userId);
            }

            return Investment::create($data);
        });
    }

    public function update(Investment $investment, array $data): Investment
    {
        return DB::transaction(function () use ($investment, $data) {
            $userId = auth()->id() ?? $investment->user_id;

            $newQuantity = isset($data['quantity']) ? (float) $data['quantity'] : (float) $investment->quantity;
            $newBuyPrice = isset($data['buy_price']) ? (float) $data['buy_price'] : (float) $investment->buy_price;
            $newCurrentPrice = isset($data['current_price']) ? (float) $data['current_price'] : (float) $investment->current_price;

            $oldTotalInvested = (float) $investment->total_invested;
            $newTotalInvested = round($newQuantity * $newBuyPrice, 2);
            $newCurrentValue = round($newQuantity * $newCurrentPrice, 2);

            $data['quantity'] = $newQuantity;
            $data['buy_price'] = $newBuyPrice;
            $data['current_price'] = $newCurrentPrice;
            $data['total_invested'] = $newTotalInvested;
            $data['current_value'] = $newCurrentValue;
            unset($data['account_id']);

            // If linked to an account and purchase capital changed, adjust the account balance & post ledger transaction
            if ($investment->account_id && abs($newTotalInvested - $oldTotalInvested) > 0.001) {
                $account = Account::where('user_id', $userId)
                    ->whereKey($investment->account_id)
                    ->lockForUpdate()
                    ->first();

                if ($account) {
                    $diff = round($newTotalInvested - $oldTotalInvested, 2);

                    if ($diff > 0) {
                        // Capital increased: check balance and debit extra
                        if ((float) $account->balance < $diff) {
                            throw new InsufficientBalanceException('Insufficient liquid account balance for capital adjustment.');
                        }
                        $account->decrement('balance', $diff);

                        \App\Modules\Transaction\Models\Transaction::create([
                            'user_id' => $userId,
                            'account_id' => $account->id,
                            'type' => 'debit',
                            'amount' => $diff,
                            'description' => "Investment Capital Adjustment (Increased): {$investment->name}",
                            'transaction_date' => now()->toDateString(),
                        ]);
                    } else {
                        // Capital decreased: refund difference back to liquid account
                        $refund = abs($diff);
                        $account->increment('balance', $refund);

                        \App\Modules\Transaction\Models\Transaction::create([
                            'user_id' => $userId,
                            'account_id' => $account->id,
                            'type' => 'credit',
                            'amount' => $refund,
                            'description' => "Investment Capital Adjustment (Refund): {$investment->name}",
                            'transaction_date' => now()->toDateString(),
                        ]);
                    }
                }
            }

            $investment->update($data);

            return $investment->fresh();
        });
    }

    public function delete(Investment $investment): bool
    {
        return DB::transaction(function () use ($investment) {
            // Soft delete child sales records alongside parent lot
            $investment->sales()->delete();
            // Soft delete investment record. Capital deduction remains in ledger for audit trail.
            return (bool) $investment->delete();
        });
    }

    public function restore(Investment $investment): bool
    {
        return DB::transaction(function () use ($investment) {
            // Restore child sales records alongside parent lot
            $investment->sales()->withTrashed()->restore();
            // Restore soft-deleted record. No-op on ledger (does not double-deduct balance).
            return (bool) $investment->restore();
        });
    }

    public function getSummary(): array
    {
        $userId = auth()->id();
        $allInvestments = Investment::where('user_id', $userId)->get();

        // Open positions are investments with remaining quantity > 0
        $openInvestments = $allInvestments->filter(fn ($inv) => $inv->remaining_quantity > 0);

        $totalInvested = (float) $openInvestments->sum(fn ($inv) => $inv->remaining_quantity * (float) $inv->buy_price);
        $totalCurrentValue = (float) $openInvestments->sum(fn ($inv) => $inv->remaining_quantity * (float) $inv->current_price);
        $unrealizedGainLoss = $totalCurrentValue - $totalInvested;

        // Realized gain/loss is calculated from active investment_sales records for active investments
        $realizedGainLoss = (float) \App\Modules\Investment\Models\InvestmentSale::where('user_id', $userId)
            ->whereHas('investment')
            ->sum('realized_gain');

        $totalGainLoss = $unrealizedGainLoss + $realizedGainLoss;

        $overallRoi = $totalInvested > 0
            ? round(($unrealizedGainLoss / $totalInvested) * 100, 2)
            : 0.00;

        $allocationByType = $openInvestments->groupBy('type')->map(function ($group, $type) use ($totalCurrentValue) {
            $typeValue = (float) $group->sum(fn ($inv) => $inv->remaining_quantity * (float) $inv->current_price);
            $percentage = $totalCurrentValue > 0 ? round(($typeValue / $totalCurrentValue) * 100, 1) : 0;

            return [
                'type' => $type,
                'count' => $group->count(),
                'total_value' => $typeValue,
                'percentage' => $percentage,
            ];
        })->values();

        return [
            'total_invested' => round($totalInvested, 2),
            'total_current_value' => round($totalCurrentValue, 2),
            'unrealized_gain_loss' => round($unrealizedGainLoss, 2),
            'realized_gain_loss' => round($realizedGainLoss, 2),
            'total_gain_loss' => round($totalGainLoss, 2),
            'overall_roi_percentage' => $overallRoi,
            'allocation_by_type' => $allocationByType,
        ];
    }

    /**
     * Fetch fully-sold investments (remaining_quantity <= 0).
     */
    public function getClosed(): Collection
    {
        return Investment::where('user_id', auth()->id())
            ->get()
            ->filter(fn ($inv) => $inv->is_fully_sold)
            ->values();
    }

    /**
     * Group active investments into consolidated holdings by symbol for groupable asset types.
     * EXCLUDES fully-sold lots (where remaining_quantity <= 0).
     * Non-groupable types (or rows with null symbol) remain individual standalone items.
     */
    public function getHoldingsGroupedBySymbol(): Collection
    {
        // Only include open lots (remaining_quantity > 0) in open holding aggregates
        $investments = Investment::where('user_id', auth()->id())
            ->get()
            ->filter(fn ($inv) => $inv->remaining_quantity > 0);

        $grouped = collect();

        // 1. Process groupable types with present symbol
        $groupable = $investments->filter(fn ($inv) => in_array($inv->type, Investment::GROUPABLE_TYPES) && !empty($inv->symbol));

        $groupableGroups = $groupable->groupBy(fn ($inv) => $inv->type . ':' . strtoupper($inv->symbol));

        foreach ($groupableGroups as $key => $lots) {
            $first = $lots->first();
            $totalQuantity = (float) $lots->sum('remaining_quantity');
            $totalInvested = (float) $lots->sum(fn ($inv) => $inv->remaining_quantity * (float) $inv->buy_price);
            $currentValue = (float) $lots->sum(fn ($inv) => $inv->remaining_quantity * (float) $inv->current_price);

            $weightedAvgBuyPrice = $totalQuantity > 0 ? round($totalInvested / $totalQuantity, 8) : 0;
            $latestCurrentPrice = (float) $lots->sortByDesc('created_at')->first()->current_price;
            $gainLoss = $currentValue - $totalInvested;
            $gainLossPercentage = $totalInvested > 0 ? round(($gainLoss / $totalInvested) * 100, 2) : 0;

            $grouped->push([
                'id' => 'group:' . $first->type . ':' . $first->symbol,
                'is_grouped' => true,
                'name' => $first->name,
                'type' => $first->type,
                'symbol' => $first->symbol,
                'quantity' => $totalQuantity,
                'buy_price' => $weightedAvgBuyPrice,
                'current_price' => $latestCurrentPrice,
                'total_invested' => round($totalInvested, 2),
                'current_value' => round($currentValue, 2),
                'gain_loss' => round($gainLoss, 2),
                'gain_loss_percentage' => $gainLossPercentage,
                'currency' => $first->currency ?? 'BDT',
                'lot_count' => $lots->count(),
                'lots' => $lots->values(),
            ]);
        }

        // 2. Non-groupable types or investments without symbol remain standalone items
        $standalone = $investments->filter(fn ($inv) => !in_array($inv->type, Investment::GROUPABLE_TYPES) || empty($inv->symbol));

        foreach ($standalone as $inv) {
            $remQty = (float) $inv->remaining_quantity;
            $totInv = round($remQty * (float) $inv->buy_price, 2);
            $curVal = round($remQty * (float) $inv->current_price, 2);
            $gLoss = round($curVal - $totInv, 2);
            $gLossPct = $totInv > 0 ? round(($gLoss / $totInv) * 100, 2) : 0.00;

            $grouped->push([
                'id' => $inv->id,
                'is_grouped' => false,
                'name' => $inv->name,
                'type' => $inv->type,
                'symbol' => $inv->symbol,
                'quantity' => $remQty,
                'buy_price' => (float) $inv->buy_price,
                'current_price' => (float) $inv->current_price,
                'total_invested' => $totInv,
                'current_value' => $curVal,
                'gain_loss' => $gLoss,
                'gain_loss_percentage' => $gLossPct,
                'currency' => $inv->currency ?? 'BDT',
                'lot_count' => 1,
                'lots' => [$inv],
                'account_id' => $inv->account_id,
                'purchase_date' => $inv->purchase_date,
                'maturity_date' => $inv->maturity_date,
                'expected_return_rate' => $inv->expected_return_rate,
                'notes' => $inv->notes,
            ]);
        }

        return $grouped;
    }
}
