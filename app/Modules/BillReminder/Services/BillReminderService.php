<?php

namespace App\Modules\BillReminder\Services;

use App\Modules\BillReminder\Models\BillReminder;
use App\Modules\Recurring\Models\RecurringTransaction;
use Illuminate\Support\Collection;

class BillReminderService
{
    public function getAll(): Collection
    {
        return BillReminder::where('user_id', auth()->id())
            ->with('recurringTransaction')
            ->orderByRaw("CASE WHEN is_read = 0 AND is_active = 1 THEN 0 WHEN is_active = 1 THEN 1 ELSE 2 END")
            ->orderBy('due_date', 'asc')
            ->get();
    }

    public function getUpcoming(int $limit = 5): Collection
    {
        return BillReminder::where('user_id', auth()->id())
            ->active()
            ->unread()
            ->orderBy('due_date', 'asc')
            ->limit($limit)
            ->get();
    }

    public function getSummary(): array
    {
        $all = BillReminder::where('user_id', auth()->id())->get();
        $active = $all->where('is_active', true);
        $unread = $active->where('is_read', false);

        $overdue = $unread->filter(function ($r) {
            return $r->due_date->isPast();
        });

        $dueSoon = $unread->filter(function ($r) {
            return !$r->due_date->isPast() && $r->days_until_due <= $r->reminder_days;
        });

        $totalDue = $active->where('is_read', false)->sum('amount');

        return [
            'active_count'  => $active->count(),
            'unread_count'  => $unread->count(),
            'overdue_count' => $overdue->count(),
            'due_soon_count' => $dueSoon->count(),
            'total_due'     => round($totalDue, 2),
        ];
    }

    public function getCalendarData(string $month): Collection
    {
        $start = now()->parse($month)->startOfMonth();
        $end = $start->copy()->endOfMonth();

        return BillReminder::where('user_id', auth()->id())
            ->active()
            ->whereDate('due_date', '>=', $start->toDateString())
            ->whereDate('due_date', '<=', $end->toDateString())
            ->orderBy('due_date')
            ->get();
    }

    public function create(array $data): BillReminder
    {
        $data['user_id'] = auth()->id();
        return BillReminder::create($data);
    }

    public function update(BillReminder $reminder, array $data): BillReminder
    {
        $reminder->update($data);
        return $reminder;
    }

    public function delete(BillReminder $reminder): bool
    {
        return $reminder->delete();
    }

    public function markAsRead(BillReminder $reminder): BillReminder
    {
        $reminder->update(['is_read' => true]);
        return $reminder;
    }

    public function markAllAsRead(): void
    {
        BillReminder::where('user_id', auth()->id())
            ->unread()
            ->update(['is_read' => true]);
    }

    public function toggleActive(BillReminder $reminder): BillReminder
    {
        $reminder->update(['is_active' => ! $reminder->is_active]);
        return $reminder;
    }

    /**
     * Auto-generate reminders from recurring transactions that are due soon.
     */
    public function syncFromRecurring(): int
    {
        $userId = auth()->id();
        $created = 0;

        $dueRecurring = RecurringTransaction::where('user_id', $userId)
            ->active()
            ->whereNotNull('next_due_date')
            ->get();

        foreach ($dueRecurring as $rt) {
            $existing = BillReminder::where('user_id', $userId)
                ->where('recurring_transaction_id', $rt->id)
                ->whereDate('due_date', $rt->next_due_date->toDateString())
                ->exists();

            if ($existing) {
                continue;
            }

            BillReminder::create([
                'user_id'                  => $userId,
                'recurring_transaction_id' => $rt->id,
                'title'                    => $rt->name,
                'description'              => $rt->description,
                'amount'                   => $rt->amount,
                'due_date'                 => $rt->next_due_date,
                'frequency'                => $rt->frequency,
                'reminder_days'            => $rt->reminder_days,
                'is_active'                => true,
                'is_read'                  => false,
            ]);

            $created++;
        }

        return $created;
    }

    /**
     * Get reminders that need to be notified (due within reminder_days, not yet notified for this due date).
     */
    public function getRemindersToNotify(): Collection
    {
        $today = now()->startOfDay();

        return BillReminder::where('is_active', true)
            ->where(function ($q) use ($today) {
                // Overdue and not notified
                $q->where(function ($q2) use ($today) {
                    $q2->whereDate('due_date', '<', $today->toDateString())
                       ->where(function ($q3) {
                           $q3->whereNull('last_notified_at')
                              ->orWhereRaw('DATE(last_notified_at) < due_date');
                       });
                });
                // Due soon (within reminder window) and not notified
                $q->orWhere(function ($q2) use ($today) {
                    $q2->whereDate('due_date', '>=', $today->toDateString())
                       ->whereDate('due_date', '<=', $today->copy()->addDays(7)->toDateString())
                       ->where(function ($q3) {
                           $q3->whereNull('last_notified_at')
                              ->orWhereRaw('DATE(last_notified_at) < due_date');
                       });
                });
            })
            ->with('recurringTransaction')
            ->get();
    }
}
