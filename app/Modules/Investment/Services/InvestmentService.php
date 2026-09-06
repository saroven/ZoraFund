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
        // Soft delete investment record. Capital deduction remains in ledger for audit trail.
        return (bool) $investment->delete();
    }

    public function restore(Investment $investment): bool
    {
        // Restore soft-deleted record. No-op on ledger (does not double-deduct balance).
        return (bool) $investment->restore();
    }

    public function getSummary(): array
    {
        $investments = $this->getAll();

        $totalInvested = (float) $investments->sum('total_invested');
        $totalCurrentValue = (float) $investments->sum('current_value');
        $totalGainLoss = $totalCurrentValue - $totalInvested;

        $overallRoi = $totalInvested > 0
            ? round(($totalGainLoss / $totalInvested) * 100, 2)
            : 0.00;

        $allocationByType = $investments->groupBy('type')->map(function ($group, $type) use ($totalCurrentValue) {
            $typeValue = (float) $group->sum('current_value');
            $percentage = $totalCurrentValue > 0 ? round(($typeValue / $totalCurrentValue) * 100, 1) : 0;

            return [
                'type' => $type,
                'count' => $group->count(),
                'total_value' => $typeValue,
                'percentage' => $percentage,
            ];
        })->values();

        return [
            'total_invested' => $totalInvested,
            'total_current_value' => $totalCurrentValue,
            'total_gain_loss' => $totalGainLoss,
            'overall_roi_percentage' => $overallRoi,
            'allocation_by_type' => $allocationByType,
        ];
    }
}
