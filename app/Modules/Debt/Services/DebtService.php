<?php

namespace App\Modules\Debt\Services;

use App\Modules\Debt\Models\Debt;
use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class DebtService
{
    public function getAll(): Collection
    {
        return Debt::where('user_id', auth()->id())
            ->with(['payments.account'])
            ->orderByRaw("CASE status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 WHEN 'paid_off' THEN 2 END")
            ->orderBy('created_at', 'desc')
            ->get();
    }

    public function create(array $data, ?string $accountId = null): Debt
    {
        return DB::transaction(function () use ($data, $accountId) {
            // Owner comes from the BelongsToUser trait (web context only).
            unset($data['user_id']);

            // If current_balance not specified, default to total_amount
            if (!isset($data['current_balance']) || $data['current_balance'] === null || $data['current_balance'] === '') {
                $data['current_balance'] = $data['total_amount'];
            }

            if ((float) $data['current_balance'] <= 0) {
                $data['status'] = 'paid_off';
            }

            if ($accountId) {
                $data['linked_account_id'] = $accountId;
            }

            $debt = Debt::create($data);

            // Credit loan amount to selected account
            if ($accountId) {
                $account = Account::where('user_id', auth()->id())->find($accountId);
                if ($account) {
                    $account->increment('balance', (float) $data['total_amount']);

                    Transaction::create([
                        'account_id' => $account->id,
                        'debt_id' => $debt->id,
                        'type' => 'income',
                        'amount' => (float) $data['total_amount'],
                        'description' => "Loan Received: {$debt->name}",
                        'transaction_date' => now()->toDateString(),
                    ]);
                }
            }

            return $debt;
        });
    }

    public function update(Debt $debt, array $data): Debt
    {
        // Keep status truthful: zero balance is always paid_off, and a
        // paid_off debt that regains a balance returns to active.
        if (isset($data['current_balance'])) {
            $data['status'] = (float) $data['current_balance'] <= 0
                ? 'paid_off'
                : ($debt->status === 'paid_off' ? 'active' : ($data['status'] ?? $debt->status));
        }

        $debt->update($data);
        return $debt->fresh();
    }

    public function delete(Debt $debt): bool
    {
        return DB::transaction(function () use ($debt) {
            if ($debt->linked_account_id && (float) $debt->current_balance > 0) {
                $account = Account::where('user_id', auth()->id())->find($debt->linked_account_id);
                if ($account) {
                    // Reverse remaining unpaid balance from bank account
                    $reversalAmount = (float) $debt->current_balance;
                    $account->decrement('balance', $reversalAmount);

                    Transaction::create([
                        'account_id' => $account->id,
                        'debt_id' => $debt->id,
                        'type' => 'expense',
                        'amount' => $reversalAmount,
                        'description' => "Liability Deleted / Reversal: {$debt->name}",
                        'transaction_date' => now()->toDateString(),
                    ]);
                }
            }

            return $debt->delete();
        });
    }

    public function recordPayment(Debt $debt, float $paymentAmount, ?string $accountId = null): Debt
    {
        return DB::transaction(function () use ($debt, $paymentAmount, $accountId) {
            // Never deduct more than is owed: clamp first, deduct the applied amount.
            $appliedAmount = min($paymentAmount, max(0, (float) $debt->current_balance));
            $newBalance = max(0, (float) $debt->current_balance - $paymentAmount);
            $status = $newBalance <= 0 ? 'paid_off' : ($debt->status === 'paid_off' ? 'active' : $debt->status);

            $debt->update([
                'current_balance' => $newBalance,
                'status' => $status,
            ]);

            if ($accountId && $appliedAmount > 0) {
                $account = Account::where('user_id', auth()->id())->lockForUpdate()->find($accountId);
                if ($account) {
                    $account->decrement('balance', $appliedAmount);

                    Transaction::create([
                        'account_id' => $account->id,
                        'debt_id' => $debt->id,
                        'type' => 'expense',
                        'amount' => $appliedAmount,
                        'description' => "Debt Pay-Down: {$debt->name}",
                        'transaction_date' => now()->toDateString(),
                    ]);
                }
            }

            return $debt->fresh(['payments']);
        });
    }

    public function getSummary(): array
    {
        $debts = Debt::where('user_id', auth()->id())->get();
        $activeDebts = $debts->where('status', 'active');

        $totalLiabilities = $activeDebts->sum('current_balance');
        $totalOriginalPrincipal = $activeDebts->sum('total_amount');
        $totalPaidPrincipal = max(0, $totalOriginalPrincipal - $totalLiabilities);
        $monthlyMinimums = $activeDebts->sum('minimum_payment');

        // Weighted APR calculation
        $weightedAprSum = 0;
        foreach ($activeDebts as $d) {
            if ($d->interest_rate && $d->current_balance > 0) {
                $weightedAprSum += ($d->current_balance * $d->interest_rate);
            }
        }
        $weightedApr = $totalLiabilities > 0 ? round($weightedAprSum / $totalLiabilities, 2) : 0;

        return [
            'total_debts' => $debts->count(),
            'active_debts' => $activeDebts->count(),
            'paid_off_debts' => $debts->where('status', 'paid_off')->count(),
            'total_liabilities' => (float) $totalLiabilities,
            'total_paid_principal' => (float) $totalPaidPrincipal,
            'monthly_minimums' => (float) $monthlyMinimums,
            'weighted_apr' => (float) $weightedApr,
        ];
    }
}
