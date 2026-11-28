<?php

namespace App\Modules\Notification\Adapters;

use App\Modules\Lending\Models\Lending;
use App\Modules\Notification\Contracts\Remindable;
use App\Modules\Notification\Support\DueItem;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * Lending due-date adapter: active loans given out with a due_date at or before
 * the window end (covers overdue + upcoming). Settled / written-off lendings
 * never produce due items.
 */
class LendingDueAdapter implements Remindable
{
    public static function reminderType(): string
    {
        return 'lending_due';
    }

    public static function dueBetween(string $userId, Carbon $from, Carbon $to): Collection
    {
        $rows = Lending::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->where('status', 'active')
            ->whereNotNull('due_date')
            ->whereDate('due_date', '<=', $to->toDateString())
            ->orderBy('due_date')
            ->get();

        return $rows->map(fn (Lending $lending) => new DueItem(
            type: self::reminderType(),
            payableType: 'lending',
            payableId: $lending->id,
            title: "Loan to {$lending->borrower_name}",
            amount: (float) $lending->outstanding_balance,
            dueDate: Carbon::parse($lending->due_date),
            actionUrl: '/lendings',
            meta: $lending->purpose,
        ));
    }
}
