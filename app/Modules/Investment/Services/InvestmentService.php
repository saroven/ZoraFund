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
            // Immutability rule: if investment is linked to an account, capital fields cannot change.
            if ($investment->account_id) {
                unset($data['account_id'], $data['quantity'], $data['buy_price']);
            }

            $quantity = (float) ($data['quantity'] ?? $investment->quantity);
            $buyPrice = (float) ($data['buy_price'] ?? $investment->buy_price);
            $currentPrice = (float) ($data['current_price'] ?? $investment->current_price);

            $data['total_invested'] = round($quantity * $buyPrice, 2);
            $data['current_value'] = round($quantity * $currentPrice, 2);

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
