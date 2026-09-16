<?php

namespace App\Modules\Notification\Adapters;

use App\Modules\Notification\Contracts\Remindable;
use App\Modules\Notification\Support\DueItem;
use App\Modules\Recurring\Models\RecurringTransaction;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * Bill adapter: active recurring schedules with a next_due_date at or before
 * the window end (covers overdue + upcoming, mirroring DebtDueAdapter).
 * Overdue manual bills keep their past next_due_date until settled, so a
 * lower window bound would silently drop them from reminders even though
 * ReminderService::applyRules() explicitly keeps overdue items.
 * Paused / cancelled / completed schedules never produce due items.
 */
class RecurringDueAdapter implements Remindable
{
    public static function reminderType(): string
    {
        return 'bill_due';
    }

    public static function dueBetween(string $userId, Carbon $from, Carbon $to): Collection
    {
        $rows = RecurringTransaction::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('status', 'active')
            ->whereNotNull('next_due_date')
            ->whereDate('next_due_date', '<=', $to->toDateString())
            ->with(['account:id,name', 'category:id,name'])
            ->orderBy('next_due_date')
            ->get();

        return $rows->map(fn (RecurringTransaction $rt) => new DueItem(
            type: self::reminderType(),
            payableType: 'recurring',
            payableId: $rt->id,
            title: $rt->name,
            amount: $rt->amount !== null ? (float) $rt->amount : null,
            dueDate: $rt->next_due_date->copy(),
            actionUrl: '/recurring',
            meta: $rt->frequency,
            channels: $rt->channels,
        ));
    }
}
