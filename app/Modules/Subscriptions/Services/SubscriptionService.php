<?php

namespace App\Modules\Subscriptions\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Subscriptions\Models\Subscription;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class SubscriptionService
{
    public function getAll(): Collection
    {
        return Subscription::where('user_id', auth()->id())
            ->with(['account', 'category'])
            ->orderByRaw("CASE status WHEN 'active' THEN 0 WHEN 'paused' THEN 1 WHEN 'cancelled' THEN 2 END")
            ->orderBy('next_due_date')
            ->get();
    }

    public function getSummary(): array
    {
        $subscriptions = Subscription::where('user_id', auth()->id())
            ->where('status', 'active')
            ->get();

        $totalMonthly = $subscriptions->sum('monthly_cost');
        $overdue = $subscriptions->filter->is_overdue;
        $dueSoon = $subscriptions->filter->is_due_soon;

        return [
            'active_count'         => $subscriptions->count(),
            'overdue_count'        => $overdue->count(),
            'due_soon_count'       => $dueSoon->count(),
            'total_monthly_cost'   => round($totalMonthly, 2),
            'total_yearly_cost'    => round($totalMonthly * 12, 2),
        ];
    }

    public function create(array $data): Subscription
    {
        // Owner comes from the BelongsToUser trait (web context only).
        unset($data['user_id']);

        return Subscription::create($data);
    }

    public function update(Subscription $subscription, array $data): Subscription
    {
        unset($data['user_id']);

        $subscription->update($data);
        return $subscription->fresh(['account', 'category']);
    }

    public function delete(Subscription $subscription): bool
    {
        return $subscription->delete();
    }

    public function markPaid(Subscription $subscription, array $data = []): Subscription
    {
        abort_if($subscription->status !== 'active', 422, 'Only active subscriptions can record a payment.');

        $paidDate = $data['paid_date'] ?? now()->toDateString();
        $recordTxn = isset($data['record_transaction'])
            ? (bool) $data['record_transaction']
            : ($subscription->auto_record && $subscription->account_id);
        $accountId = $data['account_id'] ?? $subscription->account_id;

        return DB::transaction(function () use ($subscription, $paidDate, $recordTxn, $accountId) {
            // Optionally record a debit transaction in the ledger.
            // Reference is deterministic per subscription+date so retries can't double-post.
            if ($recordTxn && $accountId) {
                $reference = 'SUB-' . substr($subscription->id, 0, 8) . '-' . $paidDate;

                abort_if(
                    Transaction::where('reference', $reference)->exists(),
                    422,
                    'A payment for this date has already been recorded.'
                );

                // Owner comes from the subscription itself (not auth()) so this
                // stays correct inside queue/console contexts where auth is null.
                $ownerId = $subscription->user_id;
                $account = Account::where('user_id', $ownerId)
                    ->lockForUpdate()
                    ->findOrFail($accountId);

                $account->decrement('balance', (float) $subscription->amount);

                $transaction = new Transaction([
                    'account_id'       => $account->id,
                    'category_id'      => $subscription->category_id,
                    'type'             => 'debit',
                    'amount'           => $subscription->amount,
                    'description'      => $subscription->name . ' — recurring payment',
                    'transaction_date' => $paidDate,
                    'is_recurring'     => true,
                    'payee'            => $subscription->name,
                    'reference'        => $reference,
                    'metadata'         => ['subscription_id' => $subscription->id],
                ]);
                $transaction->user_id = $ownerId;
                $transaction->save();
            }

            // Advance the next due date
            $subscription->advanceNextDueDate();
            $subscription->last_paid_date = $paidDate;
            $subscription->save();

            return $subscription->fresh(['account', 'category']);
        });
    }

    public function toggleStatus(Subscription $subscription): Subscription
    {
        // Cancelled is terminal: never resurrect via toggle.
        abort_if($subscription->status === 'cancelled', 422, 'Cancelled subscriptions cannot be resumed.');

        $newStatus = $subscription->status === 'active' ? 'paused' : 'active';
        $subscription->update(['status' => $newStatus]);
        return $subscription->fresh(['account', 'category']);
    }
}
