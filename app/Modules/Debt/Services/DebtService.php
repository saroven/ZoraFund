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
            $ownerId = $data['user_id'] ?? auth()->id();
            abort_unless($ownerId, 401);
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
            $debt->user_id = $debt->user_id ?: $ownerId;
            $debt->save();

            // Credit loan amount to selected account
            if ($accountId) {
                $account = Account::where('user_id', $debt->user_id)->lockForUpdate()->find($accountId);
                if ($account) {
                    $account->increment('balance', (float) $data['total_amount']);

                    $tx = new Transaction([
                        'account_id' => $account->id,
                        'debt_id' => $debt->id,
                        'type' => 'credit',
                        'amount' => (float) $data['total_amount'],
                        'description' => "Loan Received: {$debt->name}",
                        'transaction_date' => now()->toDateString(),
                    ]);
                    $tx->user_id = $debt->user_id;
                    $tx->save();
                }
            }

            return $debt;
        });
    }

    public function update(Debt $debt, array $data): Debt
    {
        // current_balance is ledger-owned (recordPayment only). Strip defensively
        // in case a caller bypasses controller validation.
        unset($data['current_balance'], $data['account_id'], $data['linked_account_id']);

        $debt->update($data);
        return $debt->fresh();
    }

    public function delete(Debt $debt): bool
    {
        return DB::transaction(function () use ($debt) {
            $debt = Debt::whereKey($debt->getKey())->lockForUpdate()->firstOrFail();

            // Payments may have come from any account: only auto-reverse when
            // every payment came from the linked account. Otherwise the money
            // would stay out while the liability vanishes — require explicit
            // write-off instead of silently deleting.
            $foreignPayments = $debt->payments()->where('account_id', '!=', $debt->linked_account_id)->exists();
            abort_if($foreignPayments, 422, 'Debt has payments from other accounts; write it off explicitly.');

            if ($debt->linked_account_id && (float) $debt->current_balance > 0) {
                $account = Account::where('user_id', $debt->user_id)->lockForUpdate()->find($debt->linked_account_id);
                if ($account) {
                    // Reverse remaining unpaid balance from bank account
                    $reversalAmount = (float) $debt->current_balance;
                    $account->decrement('balance', $reversalAmount);

                    $tx = new Transaction([
                        'account_id' => $account->id,
                        'debt_id' => $debt->id,
                        'type' => 'debit',
                        'amount' => $reversalAmount,
                        'description' => "Liability Deleted / Reversal: {$debt->name}",
                        'transaction_date' => now()->toDateString(),
                    ]);
                    $tx->user_id = $debt->user_id;
                    $tx->save();
                }
            }

            return $debt->delete();
        });
    }

    public function recordPayment(Debt $debt, float $paymentAmount, string $accountId): Debt
    {
        return DB::transaction(function () use ($debt, $paymentAmount, $accountId) {
            // Lock the ledger row first: concurrent payments must serialize.
            $debt = Debt::whereKey($debt->getKey())->lockForUpdate()->firstOrFail();

            // Never deduct more than is owed: clamp first, deduct the applied amount.
            $appliedAmount = min($paymentAmount, max(0, (float) $debt->current_balance));
            $newBalance = max(0, (float) $debt->current_balance - $paymentAmount);
            $status = $newBalance <= 0 ? 'paid_off' : ($debt->status === 'paid_off' ? 'active' : $debt->status);

            $debt->update([
                'current_balance' => $newBalance,
                'status' => $status,
            ]);

            if ($appliedAmount > 0) {
                $account = Account::where('user_id', $debt->user_id)->lockForUpdate()->findOrFail($accountId);
                $account->decrement('balance', $appliedAmount);

                $tx = new Transaction([
                    'account_id' => $account->id,
                    'debt_id' => $debt->id,
                    'type' => 'debit',
                    'amount' => $appliedAmount,
                    'description' => "Debt Pay-Down: {$debt->name}",
                    'transaction_date' => now()->toDateString(),
                ]);
                $tx->user_id = $debt->user_id;
                $tx->save();
            }

            return $debt->fresh(['payments.account']);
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
