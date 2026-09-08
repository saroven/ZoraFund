<?php

namespace App\Modules\Recurring\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Notification\Services\ReminderService;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class RecurringTransactionService
{
    public function getAll(): Collection
    {
        return RecurringTransaction::where('user_id', auth()->id())
            ->with(['account', 'toAccount', 'category'])
            ->orderByRaw("CASE status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 WHEN 'completed' THEN 2 WHEN 'cancelled' THEN 3 END")
            ->orderBy('next_due_date')
            ->get();
    }

    public function getUpcoming(int $limit = 5): Collection
    {
        return RecurringTransaction::where('user_id', auth()->id())
            ->with(['account', 'toAccount', 'category'])
            ->where('status', 'active')
            ->orderBy('next_due_date', 'asc')
            ->limit($limit)
            ->get();
    }

    public function getSummary(): array
    {
        $all = RecurringTransaction::where('user_id', auth()->id())->get();
        $active = $all->where('status', 'active');

        $monthlyInflow = $active->where('type', 'income')->sum('monthly_amount');
        $monthlyExpenses = $active->where('type', 'expense')->sum('monthly_amount');
        $monthlyTransfers = $active->where('type', 'transfer')->sum('monthly_amount');
        $monthlyOutflow = $monthlyExpenses + $monthlyTransfers;

        $overdue = $active->filter->is_overdue;
        $dueSoon = $active->filter->is_due_soon;

        return [
            'active_count' => $active->count(),
            'overdue_count' => $overdue->count(),
            'due_soon_count' => $dueSoon->count(),
            'monthly_inflow' => round($monthlyInflow, 2),
            'monthly_outflow' => round($monthlyOutflow, 2),
            'monthly_expense' => round($monthlyExpenses, 2),
            'monthly_transfer' => round($monthlyTransfers, 2),
            'net_monthly' => round($monthlyInflow - $monthlyOutflow, 2),
            'total_count' => $all->count(),
            'expense_count' => $all->where('type', 'expense')->count(),
            'income_count' => $all->where('type', 'income')->count(),
            'transfer_count' => $all->where('type', 'transfer')->count(),
            'paused_count' => $all->where('status', 'paused')->count(),
            'completed_count' => $all->where('status', 'completed')->count(),
        ];
    }

    public function create(array $data): RecurringTransaction
    {
        unset($data['user_id']);

        if (empty($data['billing_day']) && ! empty($data['next_due_date'])) {
            $data['billing_day'] = (int) Carbon::parse($data['next_due_date'])->day;
        }

        return RecurringTransaction::create($data);
    }

    public function update(RecurringTransaction $recurringTransaction, array $data): RecurringTransaction
    {
        unset($data['user_id']);
        $recurringTransaction->update($data);

        return $recurringTransaction->fresh(['account', 'toAccount', 'category']);
    }

    public function delete(RecurringTransaction $recurringTransaction): bool
    {
        return $recurringTransaction->delete();
    }

    public function settle(RecurringTransaction $recurringTransaction, array $data = []): RecurringTransaction
    {
        abort_if($recurringTransaction->status !== 'active', 422, 'Only active recurring schedules can be settled.');

        $settleDate = $data['settle_date'] ?? now()->toDateString();
        $recordTxn = array_key_exists('record_transaction', $data)
            ? (bool) $data['record_transaction']
            : (bool) ($data['account_id'] ?? $recurringTransaction->account_id);

        $accountId = $data['account_id'] ?? $recurringTransaction->account_id;
        $toAccountId = $data['to_account_id'] ?? $recurringTransaction->to_account_id;

        return DB::transaction(function () use ($recurringTransaction, $settleDate, $recordTxn, $accountId, $toAccountId) {
            $ownerId = $recurringTransaction->user_id;

            if ($recordTxn && $accountId) {
                if ($recurringTransaction->type === 'transfer') {
                    abort_if(! $toAccountId, 422, 'Destination account is required for transfer recurring schedules.');
                }

                $reference = "REC-{$recurringTransaction->id}-{$settleDate}";

                abort_if(
                    Transaction::where('user_id', $ownerId)->where('reference', $reference)->exists(),
                    422,
                    'A transaction for this settlement date has already been recorded.'
                );

                if ($recurringTransaction->type === 'expense') {
                    $account = Account::where('user_id', $ownerId)
                        ->lockForUpdate()
                        ->findOrFail($accountId);

                    $account->decrement('balance', (float) $recurringTransaction->amount);

                    $transaction = new Transaction([
                        'account_id' => $account->id,
                        'category_id' => $recurringTransaction->category_id,
                        'type' => 'debit',
                        'amount' => $recurringTransaction->amount,
                        'description' => $recurringTransaction->name.' — recurring expense',
                        'transaction_date' => $settleDate,
                        'is_recurring' => true,
                        'payee' => $recurringTransaction->name,
                        'reference' => $reference,
                        'metadata' => ['recurring_transaction_id' => $recurringTransaction->id],
                    ]);
                    $transaction->user_id = $ownerId;
                    $transaction->save();
                } elseif ($recurringTransaction->type === 'income') {
                    $account = Account::where('user_id', $ownerId)
                        ->lockForUpdate()
                        ->findOrFail($accountId);

                    $account->increment('balance', (float) $recurringTransaction->amount);

                    $transaction = new Transaction([
                        'account_id' => $account->id,
                        'category_id' => $recurringTransaction->category_id,
                        'type' => 'credit',
                        'amount' => $recurringTransaction->amount,
                        'description' => $recurringTransaction->name.' — recurring income',
                        'transaction_date' => $settleDate,
                        'is_recurring' => true,
                        'payee' => $recurringTransaction->name,
                        'reference' => $reference,
                        'metadata' => ['recurring_transaction_id' => $recurringTransaction->id],
                    ]);
                    $transaction->user_id = $ownerId;
                    $transaction->save();
                } elseif ($recurringTransaction->type === 'transfer' && $toAccountId) {
                    abort_if($accountId === $toAccountId, 422, 'Source and destination accounts must differ.');

                    // Deterministic locking order (sort account IDs) to eliminate deadlocks
                    $accountIds = [$accountId, $toAccountId];
                    sort($accountIds);

                    $lockedAccounts = Account::where('user_id', $ownerId)
                        ->whereIn('id', $accountIds)
                        ->lockForUpdate()
                        ->get()
                        ->keyBy('id');

                    $fromAccount = $lockedAccounts->get($accountId);
                    $toAccount = $lockedAccounts->get($toAccountId);

                    abort_if(! $fromAccount || ! $toAccount, 404, 'Transfer accounts not found.');

                    $fromAccount->decrement('balance', (float) $recurringTransaction->amount);
                    $toAccount->increment('balance', (float) $recurringTransaction->amount);

                    $transaction = new Transaction([
                        'account_id' => $fromAccount->id,
                        'to_account_id' => $toAccount->id,
                        'type' => 'transfer',
                        'amount' => $recurringTransaction->amount,
                        'description' => $recurringTransaction->name.' — recurring transfer',
                        'transaction_date' => $settleDate,
                        'is_recurring' => true,
                        'reference' => $reference,
                        'metadata' => ['recurring_transaction_id' => $recurringTransaction->id],
                    ]);
                    $transaction->user_id = $ownerId;
                    $transaction->save();
                }
            }

            // Clear auto-record failure counter on success
            if (is_array($recurringTransaction->metadata) && isset($recurringTransaction->metadata['auto_record_failures'])) {
                $meta = $recurringTransaction->metadata;
                unset($meta['auto_record_failures']);
                $recurringTransaction->metadata = $meta;
            }

            // Advance schedule & cycles
            $recurringTransaction->advanceNextDueDate();
            $recurringTransaction->last_paid_date = $settleDate;
            $recurringTransaction->save();

            // Dismiss matching due-date notifications. Money movement wins:
            // a notification failure degrades to a stale bell item, never a failed settle.
            try {
                app(ReminderService::class)
                    ->dismissForPayable($ownerId, 'recurring', $recurringTransaction->id);
            } catch (\Throwable $e) {
                report($e);
            }

            return $recurringTransaction->fresh(['account', 'toAccount', 'category']);
        });
    }

    public function toggleStatus(RecurringTransaction $recurringTransaction): RecurringTransaction
    {
        abort_if(
            in_array($recurringTransaction->status, ['cancelled', 'completed']),
            422,
            'Cancelled or completed recurring schedules cannot be resumed via toggle.'
        );

        $newStatus = $recurringTransaction->status === 'active' ? 'paused' : 'active';
        $recurringTransaction->update(['status' => $newStatus]);

        return $recurringTransaction->fresh(['account', 'toAccount', 'category']);
    }
}
