<?php

namespace App\Modules\Investment\Services;

use App\Exceptions\InsufficientLotQuantityException;
use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\Investment;
use App\Modules\Investment\Models\InvestmentSale;
use App\Services\LedgerService;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class InvestmentSaleService
{
    public function __construct(
        private LedgerService $ledgerService
    ) {}

    /**
     * Record a sale (liquidation) against a specific purchase lot.
     */
    public function sell(Investment $lot, array $data): InvestmentSale
    {
        return DB::transaction(function () use ($lot, $data) {
            $userId = auth()->id();

            // 1. Strict Lock Ordering: Lock Investment lot first
            $lockedLot = Investment::where('user_id', $userId)
                ->lockForUpdate()
                ->findOrFail($lot->id);

            // 2. Lock Credit Account second
            $creditAccountId = $data['credit_account_id'];
            $lockedAccount = Account::where('user_id', $userId)
                ->whereIn('type', Account::LIQUID_TYPES)
                ->lockForUpdate()
                ->findOrFail($creditAccountId);

            // 3. Compute live remaining open quantity under lock
            $soldSoFar = (float) $lockedLot->sales()->sum('quantity_sold');
            $remaining = (float) $lockedLot->quantity - $soldSoFar;
            $quantitySold = (float) $data['quantity_sold'];

            if ($quantitySold > round($remaining, 8)) {
                throw new InsufficientLotQuantityException(
                    "Cannot sell {$quantitySold} units. Only " . round($remaining, 8) . " units remain available in this lot."
                );
            }

            $sellPrice = (float) $data['sell_price'];
            $buyPrice = (float) $lockedLot->buy_price;
            $sellDate = $data['sell_date'];

            // 4. Calculate exact financial realization metrics
            $grossProceeds = round($quantitySold * $sellPrice, 2);
            $costBasis = round($quantitySold * $buyPrice, 2);
            $realizedGain = round($grossProceeds - $costBasis, 2);
            $realizedGainPercentage = $costBasis > 0 ? round(($realizedGain / $costBasis) * 100, 2) : 0.00;

            // 5. Credit gross proceeds to liquid account via LedgerService
            $this->ledgerService->recordInvestmentSale(
                $lockedAccount,
                $lockedLot->name,
                $grossProceeds,
                $userId,
                $sellDate
            );

            // 6. Create investment_sales record without mutating original investments lot
            $sale = new InvestmentSale([
                'investment_id' => $lockedLot->id,
                'credit_account_id' => $lockedAccount->id,
                'quantity_sold' => $quantitySold,
                'sell_price' => $sellPrice,
                'gross_proceeds' => $grossProceeds,
                'cost_basis' => $costBasis,
                'realized_gain' => $realizedGain,
                'realized_gain_percentage' => $realizedGainPercentage,
                'sell_date' => $sellDate,
                'notes' => $data['notes'] ?? null,
            ]);
            $sale->user_id = $userId;
            $sale->save();

            return $sale;
        });
    }

    /**
     * Get all active sales for a specific investment lot.
     */
    public function getSalesForLot(Investment $lot): Collection
    {
        return InvestmentSale::with('creditAccount')
            ->where('user_id', auth()->id())
            ->where('investment_id', $lot->id)
            ->orderBy('sell_date', 'desc')
            ->orderBy('created_at', 'desc')
            ->get();
    }

    /**
     * Soft-delete a sale record (undo sale).
     *
     * Note: Soft-deleting a sale record does NOT reverse the account credit.
     * Restoring quantity to "unsold" is a manual record correction.
     */
    public function undoSale(InvestmentSale $sale): void
    {
        DB::transaction(function () use ($sale) {
            $saleToDelete = InvestmentSale::where('user_id', auth()->id())
                ->findOrFail($sale->id);

            $saleToDelete->delete();
        });
    }
}
