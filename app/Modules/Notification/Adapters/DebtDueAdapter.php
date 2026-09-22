<?php

namespace App\Modules\Notification\Adapters;

use App\Modules\Debt\Models\Debt;
use App\Modules\Notification\Contracts\Remindable;
use App\Modules\Notification\Support\DueItem;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * Debt EMI adapter: active debts with a next_payment_date at or before
 * the window end (covers overdue + upcoming). Paid-off / paused debts
 * never produce due items.
 */
class DebtDueAdapter implements Remindable
{
    public static function reminderType(): string
    {
        return 'debt_emi';
    }

    public static function dueBetween(string $userId, Carbon $from, Carbon $to): Collection
    {
        $rows = Debt::withoutGlobalScope('user')
            ->where('user_id', $userId)
            ->where('status', 'active')
            ->whereNotNull('next_payment_date')
            ->whereDate('next_payment_date', '<=', $to->toDateString())
            ->orderBy('next_payment_date')
            ->get();

        return $rows->map(fn (Debt $debt) => new DueItem(
            type: self::reminderType(),
            payableType: 'debt',
            payableId: $debt->id,
            title: $debt->name,
            amount: $debt->minimum_payment !== null ? (float) $debt->minimum_payment : null,
            dueDate: Carbon::parse($debt->next_payment_date),
            actionUrl: '/debts',
            meta: $debt->type,
        ));
    }
}
