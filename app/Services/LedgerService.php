<?php

namespace App\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use App\Modules\Goal\Models\Goal;
use App\Modules\Lending\Models\Lending;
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
        // Virtual goal allocations do not alter physical account balances
        if (! empty($transaction->metadata['is_allocation'])) {
            return;
        }

        $this->lockAccountsInOrder(
            array_filter([$transaction->account_id, $transaction->to_account_id]),
            $transaction->user_id
        );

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
        // Virtual goal allocations do not alter physical account balances
        if (! empty($transaction->metadata['is_allocation'])) {
            return;
        }

        $this->lockAccountsInOrder(
            array_filter([$transaction->account_id, $transaction->to_account_id]),
            $transaction->user_id
        );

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

    /** Lock accounts in ascending UUID order (deadlock-free). */
    private function lockAccountsInOrder(array $accountIds, string $userId): void
    {
        $sorted = collect($accountIds)->filter()->unique()->sort()->values();

        if ($sorted->isEmpty()) {
            return;
        }

        Account::where('user_id', $userId)
            ->whereIn('id', $sorted->all())
            ->lockForUpdate()
            ->get(['id']);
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
        $lockedAccount = Account::withTrashed()->where('user_id', $debt->user_id)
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
     * Record a goal deposit by logging a virtual savings allocation.
     * In accordance with canonical financial domain rules:
     * - Goal allocations are virtual/savings envelopes within the funding account.
     * - They do NOT decrement physical account balance.
     * - They do NOT count as ordinary expense burn.
     */
    public function recordGoalDeposit(Account $account, Goal $goal, float $appliedAmount): Transaction
    {
        $lockedAccount = Account::where('user_id', $goal->user_id)
            ->lockForUpdate()
            ->findOrFail($account->id);

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'type' => 'debit',
            'amount' => $appliedAmount,
            'description' => "Goal Allocation: {$goal->name}",
            'transaction_date' => now()->toDateString(),
            'metadata' => [
                'goal_id' => $goal->id,
                'is_allocation' => true,
            ],
        ]);
        $tx->user_id = $goal->user_id;
        $tx->save();

        return $tx;
    }

    /** Virtual goal withdrawal; no physical balance change. */
    public function recordGoalWithdrawal(Account $account, Goal $goal, float $amount): Transaction
    {
        $lockedAccount = Account::where('user_id', $goal->user_id)
            ->lockForUpdate()
            ->findOrFail($account->id);

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'type' => 'credit',
            'amount' => $amount,
            'description' => "Goal Withdrawal: {$goal->name}",
            'transaction_date' => now()->toDateString(),
            'metadata' => [
                'goal_id' => $goal->id,
                'is_allocation' => true,
                'allocation_action' => 'withdrawal',
            ],
        ]);
        $tx->user_id = $goal->user_id;
        $tx->save();

        return $tx;
    }

    /**
     * Record money lent out (initial or top-up) by debiting the source account.
     */
    public function recordLendingDisbursement(
        Account $account,
        Lending $lending,
        float $amount,
        string $action = 'disbursement',
        ?string $date = null
    ): Transaction {
        $lockedAccount = Account::where('user_id', $lending->user_id)
            ->lockForUpdate()
            ->findOrFail($account->id);

        $lockedAccount->decrement('balance', $amount);

        $label = $action === 'top_up' ? 'Lent More to' : 'Loan Given to';

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'lending_id' => $lending->id,
            'type' => 'debit',
            'amount' => $amount,
            'description' => "{$label}: {$lending->borrower_name}",
            'transaction_date' => $date ?? now()->toDateString(),
            'metadata' => [
                'is_lending' => true,
                'lending_action' => $action,
            ],
        ]);
        $tx->user_id = $lending->user_id;
        $tx->save();

        return $tx;
    }

    /**
     * Record a repayment received from a borrower by crediting the target account.
     */
    public function recordLendingRepayment(
        Account $account,
        Lending $lending,
        float $appliedAmount,
        ?string $date = null
    ): Transaction {
        $lockedAccount = Account::where('user_id', $lending->user_id)
            ->lockForUpdate()
            ->findOrFail($account->id);

        $lockedAccount->increment('balance', $appliedAmount);

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'lending_id' => $lending->id,
            'type' => 'credit',
            'amount' => $appliedAmount,
            'description' => "Paid Back by: {$lending->borrower_name}",
            'transaction_date' => $date ?? now()->toDateString(),
            'metadata' => [
                'is_lending' => true,
                'lending_action' => 'repayment',
            ],
        ]);
        $tx->user_id = $lending->user_id;
        $tx->save();

        return $tx;
    }

    /**
     * Record a bad-debt write-off journal entry without altering account balance
     * (the cash already left when the money was lent).
     */
    public function recordLendingWriteOff(Account $account, Lending $lending, float $remainingAmount): Transaction
    {
        $tx = new Transaction([
            'account_id' => $account->id,
            'lending_id' => $lending->id,
            'type' => 'debit',
            'amount' => $remainingAmount,
            'description' => "Marked as Lost: {$lending->borrower_name}",
            'transaction_date' => now()->toDateString(),
            'metadata' => [
                'is_lending' => true,
                'lending_action' => 'write_off',
                'is_allocation' => true,
            ],
        ]);
        $tx->user_id = $lending->user_id;
        $tx->save();

        return $tx;
    }

    /**
     * Record a lending deletion reversal by crediting the unrecovered amount back.
     */
    public function recordLendingReversal(Account $account, Lending $lending, float $reversalAmount): Transaction
    {
        $lockedAccount = Account::withTrashed()->where('user_id', $lending->user_id)
            ->lockForUpdate()
            ->findOrFail($account->id);

        $lockedAccount->increment('balance', $reversalAmount);

        $tx = new Transaction([
            'account_id' => $lockedAccount->id,
            'lending_id' => $lending->id,
            'type' => 'credit',
            'amount' => $reversalAmount,
            'description' => "Loan Deleted / Reversed: {$lending->borrower_name}",
            'transaction_date' => now()->toDateString(),
            'metadata' => [
                'is_lending' => true,
                'lending_action' => 'reversal',
            ],
        ]);
        $tx->user_id = $lending->user_id;
        $tx->save();

        return $tx;
    }
}
