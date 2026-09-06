<?php

namespace App\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use App\Modules\Transaction\Models\Transaction;

class LedgerService
{
    /**
     * Fetch an account owned by userId with a pessimistic write lock (lockForUpdate).
     */
    public function lockedAccount(string $accountId, string $userId): ?Account
    {
        return Account::where('user_id', $userId)
            ->whereKey($accountId)
            ->lockForUpdate()
            ->first();
    }

    /**
     * Apply a transaction's balance effect to the involved account(s).
     */
    public function applyTransaction(Transaction $transaction): void
    {
        $account = $this->lockedAccount($transaction->account_id, $transaction->user_id);

        if ($account) {
            if ($transaction->type === 'credit') {
                $account->increment('balance', (float) $transaction->amount);
            } else {
                // Both debit and transfer decrement the source account
                $account->decrement('balance', (float) $transaction->amount);
            }
        }

        // If it's a transfer, increment the destination account
        if ($transaction->type === 'transfer' && $transaction->to_account_id) {
            $toAccount = $this->lockedAccount($transaction->to_account_id, $transaction->user_id);
            if ($toAccount) {
                $toAccount->increment('balance', (float) $transaction->amount);
            }
        }
    }

    /**
     * Reverse a transaction's balance effect on the involved account(s).
     */
    public function reverseTransaction(Transaction $transaction): void
    {
        $account = $this->lockedAccount($transaction->account_id, $transaction->user_id);

        if ($account) {
            if ($transaction->type === 'credit') {
                $account->decrement('balance', (float) $transaction->amount);
            } else {
                // Both debit and transfer increment the source account back
                $account->increment('balance', (float) $transaction->amount);
            }
        }

        // If it's a transfer, decrement the destination account back
        if ($transaction->type === 'transfer' && $transaction->to_account_id) {
            $toAccount = $this->lockedAccount($transaction->to_account_id, $transaction->user_id);
            if ($toAccount) {
                $toAccount->decrement('balance', (float) $transaction->amount);
            }
        }
    }

    /**
     * Record a debt issuance by crediting the loan amount to the target account.
     */
    public function recordDebtIssuance(Account $account, Debt $debt, float $amount): Transaction
    {
        $lockedAccount = Account::where('user_id', $debt->user_id)
            ->lockForUpdate()
            ->findOrFail($account->id);

        $lockedAccount->increment('balance', $amount);

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'debt_id' => $debt->id,
            'type' => 'credit',
            'amount' => $amount,
            'description' => "Loan Received: {$debt->name}",
            'transaction_date' => now()->toDateString(),
        ]);
        $tx->user_id = $debt->user_id;
        $tx->save();

        return $tx;
    }

    /**
     * Record a debt payment by debiting the payment amount from the source account.
     */
    public function recordDebtPayment(Account $account, Debt $debt, float $appliedAmount): Transaction
    {
        $lockedAccount = Account::where('user_id', $debt->user_id)
            ->lockForUpdate()
            ->findOrFail($account->id);

        $lockedAccount->decrement('balance', $appliedAmount);

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'debt_id' => $debt->id,
            'type' => 'debit',
            'amount' => $appliedAmount,
            'description' => "Debt Pay-Down: {$debt->name}",
            'transaction_date' => now()->toDateString(),
        ]);
        $tx->user_id = $debt->user_id;
        $tx->save();

        return $tx;
    }

    /**
     * Record a debt reversal (e.g. debt deletion with unpaid balance) by debiting the remaining balance from the linked account.
     */
    public function recordDebtReversal(Account $account, Debt $debt, float $reversalAmount): Transaction
    {
        $lockedAccount = Account::where('user_id', $debt->user_id)
            ->lockForUpdate()
            ->findOrFail($account->id);

        $lockedAccount->decrement('balance', $reversalAmount);

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'debt_id' => $debt->id,
            'type' => 'debit',
            'amount' => $reversalAmount,
            'description' => "Liability Deleted / Reversal: {$debt->name}",
            'transaction_date' => now()->toDateString(),
        ]);
        $tx->user_id = $debt->user_id;
        $tx->save();

        return $tx;
    }

    /**
     * Record a goal deposit by debiting the deposit amount from the source account.
     */
    public function recordGoalDeposit(Account $account, Goal $goal, float $appliedAmount): Transaction
    {
        $lockedAccount = Account::where('user_id', $goal->user_id)
            ->lockForUpdate()
            ->findOrFail($account->id);

        $lockedAccount->decrement('balance', $appliedAmount);

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'type' => 'debit',
            'amount' => $appliedAmount,
            'description' => "Goal Deposit: {$goal->name}",
            'transaction_date' => now()->toDateString(),
            'metadata' => ['goal_id' => $goal->id],
        ]);
        $tx->user_id = $goal->user_id;
        $tx->save();

        return $tx;
    }

    /**
     * Record an investment purchase by debiting the total purchase capital from the source liquid account.
     */
    public function recordInvestmentPurchase(Account $account, string $investmentName, float $appliedAmount, string $userId): Transaction
    {
        $lockedAccount = Account::where('user_id', $userId)
            ->lockForUpdate()
            ->findOrFail($account->id);

        if ((float) $lockedAccount->balance < $appliedAmount) {
            throw new \App\Exceptions\InsufficientBalanceException('Insufficient liquid account balance for this purchase.');
        }

        $lockedAccount->decrement('balance', $appliedAmount);

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'type' => 'debit',
            'amount' => $appliedAmount,
            'description' => "Investment Purchase: {$investmentName}",
            'transaction_date' => now()->toDateString(),
        ]);
        $tx->user_id = $userId;
        $tx->save();

        return $tx;
    }

    /**
     * Record an investment sale by crediting the gross proceeds to the target liquid account.
     */
    public function recordInvestmentSale(Account $account, string $investmentName, float $grossProceeds, string $userId, ?string $saleDate = null): Transaction
    {
        $lockedAccount = Account::where('user_id', $userId)
            ->lockForUpdate()
            ->findOrFail($account->id);

        $lockedAccount->increment('balance', $grossProceeds);

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'type' => 'credit',
            'amount' => $grossProceeds,
            'description' => "Investment Sale: {$investmentName}",
            'transaction_date' => $saleDate ?? now()->toDateString(),
        ]);
        $tx->user_id = $userId;
        $tx->save();

        return $tx;
    }
}
