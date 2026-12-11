<?php

namespace App\Modules\Recurring\Services;

use App\Models\User;
use App\Modules\Account\Models\Account;
use App\Modules\Notification\Services\ReminderService;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Notifications\StaleSubscriptionDigestNotification;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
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
        $paused = $all->where('status', 'paused');
        $completed = $all->where('status', 'completed');

        $expenses = $active->where('type', 'expense');
        $incomes = $active->where('type', 'income');
        $transfers = $active->where('type', 'transfer');

        $monthlyExpense = $expenses->sum('monthly_amount');
        $monthlyIncome = $incomes->sum('monthly_amount');
        $monthlyTransfer = $transfers->sum('monthly_amount');

        return [
            'total_count' => $all->count(),
            'active_count' => $active->count(),
            'paused_count' => $paused->count(),
            'completed_count' => $completed->count(),
            'expense_count' => $all->where('type', 'expense')->count(),
            'income_count' => $all->where('type', 'income')->count(),
            'transfer_count' => $all->where('type', 'transfer')->count(),
            'overdue_count' => $active->filter->is_overdue->count(),
            'due_soon_count' => $active->filter->is_due_soon->count(),
            'monthly_outflow' => round($monthlyExpense + $monthlyTransfer, 2),
            'monthly_inflow' => round($monthlyIncome, 2),
            'monthly_expense' => round($monthlyExpense, 2),
            'monthly_transfer' => round($monthlyTransfer, 2),
            'net_monthly' => round($monthlyIncome - $monthlyExpense, 2),
        ];
    }

    /**
     * Subscription audit: per-schedule annual burn with stale / top-spend
     * flags over active expense schedules, plus rollup totals.
     *
     * A schedule is `stale` when nothing was paid in the last 90 days and
     * the schedule itself is older than 60 days (brand-new rules get a
     * grace period). `top_spend` marks the 3 costliest yearly amounts.
     */
    public function getAudit(?string $userId = null): array
    {
        $userId = $userId ?? auth()->id();
        $cutoff = now()->subDays(90)->toDateString();

        $schedules = RecurringTransaction::where('user_id', $userId)
            ->where('status', 'active')
            ->where('type', 'expense')
            ->with(['account:id,name', 'category:id,name'])
            ->orderBy('name')
            ->get();

        $items = $schedules->map(function (RecurringTransaction $rt) use ($userId, $cutoff) {
            $settled = Transaction::where('user_id', $userId)
                ->where(function ($q) use ($rt) {
                    $q->whereJsonContains('metadata->recurring_transaction_id', $rt->id)
                        ->orWhere('reference', 'like', "REC-{$rt->id}-%");
                })
                ->whereDate('transaction_date', '>=', $cutoff)
                ->get();

            $lastPaid = $rt->last_paid_date?->toDateString();
            $stale = $lastPaid === null
                ? ($rt->created_at ? $rt->created_at->lt(now()->subDays(60)) : false)
                : Carbon::parse($lastPaid)->lt(now()->subDays(90));

            return [
                'id' => $rt->id,
                'name' => $rt->name,
                'amount' => (float) $rt->amount,
                'frequency' => $rt->frequency,
                'monthly_amount' => round((float) $rt->monthly_amount, 2),
                'yearly_amount' => round((float) $rt->yearly_amount, 2),
                'next_due_date' => $rt->next_due_date?->toDateString(),
                'last_paid_date' => $lastPaid,
                'settlements_90d' => $settled->count(),
                'paid_90d' => round((float) $settled->sum('amount'), 2),
                'account_name' => $rt->account?->name,
                'category_name' => $rt->category?->name,
                'stale' => $stale,
                'top_spend' => false,
            ];
        })->sortByDesc('yearly_amount')->values();

        $items = $items->map(function ($item, $i) use ($items) {
            if ($i < 3 && $items->count() > 1 && $item['yearly_amount'] > 0) {
                $item['top_spend'] = true;
            }

            return $item;
        });

        return [
            'subscription_count' => $items->count(),
            'monthly_burn' => round($items->sum('monthly_amount'), 2),
            'annual_burn' => round($items->sum('yearly_amount'), 2),
            'paid_last_90d' => round($items->sum('paid_90d'), 2),
            'stale_count' => $items->where('stale', true)->count(),
            'subscriptions' => $items->all(),
        ];
    }

    /**
     * Batch pause all active expense subscriptions flagged as stale.
     */
    public function pauseStale(?string $userId = null): int
    {
        $userId = $userId ?? auth()->id();
        if (! $userId) {
            return 0;
        }

        $audit = $this->getAudit($userId);
        $staleIds = collect($audit['subscriptions'])
            ->where('stale', true)
            ->pluck('id')
            ->all();

        if (empty($staleIds)) {
            return 0;
        }

        return RecurringTransaction::where('user_id', $userId)
            ->whereIn('id', $staleIds)
            ->where('status', 'active')
            ->update(['status' => 'paused']);
    }

    /**
     * Send monthly subscription audit digest notification if dormant rules exist.
     * Rate-limited to once every 30 days unless forced.
     */
    public function sendStaleSubscriptionDigest(User|string $user, bool $force = false): bool
    {
        $userModel = is_string($user) ? User::find($user) : $user;
        if (! $userModel || ! $userModel->email) {
            return false;
        }

        $audit = $this->getAudit($userModel->id);
        $stale = collect($audit['subscriptions'])->where('stale', true)->values()->all();

        if (empty($stale)) {
            return false;
        }

        $cacheKey = "stale_audit_digest:{$userModel->id}:".now()->format('Y-m');
        if (! $force && Cache::has($cacheKey)) {
            return false;
        }

        $totalAnnualBurn = (float) collect($stale)->sum('yearly_amount');

        $userModel->notify(new StaleSubscriptionDigestNotification($stale, $totalAnnualBurn));
        Cache::put($cacheKey, true, now()->addDays(30));

        return true;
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
        return DB::transaction(function () use ($recurringTransaction) {
            $recurringTransaction = RecurringTransaction::whereKey($recurringTransaction->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            Transaction::where('user_id', $recurringTransaction->user_id)
                ->where('metadata->recurring_transaction_id', $recurringTransaction->id)
                ->update(['is_recurring' => false]);

            return (bool) $recurringTransaction->delete();
        });
    }

    public function settle(RecurringTransaction $recurringTransaction, array $data = []): RecurringTransaction
    {
        $settleDate = $data['settle_date'] ?? now()->toDateString();

        return DB::transaction(function () use ($recurringTransaction, $data, $settleDate) {
            // Serialize concurrent settlements.
            $recurringTransaction = RecurringTransaction::whereKey($recurringTransaction->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            abort_if($recurringTransaction->status !== 'active', 422, 'Only active recurring schedules can be settled.');

            $recordTxn = array_key_exists('record_transaction', $data)
                ? (bool) $data['record_transaction']
                : (bool) ($data['account_id'] ?? $recurringTransaction->account_id);

            $accountId = $data['account_id'] ?? $recurringTransaction->account_id;
            $toAccountId = $data['to_account_id'] ?? $recurringTransaction->to_account_id;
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
        return DB::transaction(function () use ($recurringTransaction) {
            $recurringTransaction = RecurringTransaction::whereKey($recurringTransaction->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            abort_if(
                in_array($recurringTransaction->status, ['cancelled', 'completed']),
                422,
                'Cancelled or completed recurring schedules cannot be resumed via toggle.'
            );

            $newStatus = $recurringTransaction->status === 'active' ? 'paused' : 'active';
            $recurringTransaction->update(['status' => $newStatus]);

            return $recurringTransaction->fresh(['account', 'toAccount', 'category']);
        });
    }
}
