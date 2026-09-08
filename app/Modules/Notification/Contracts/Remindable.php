<?php

namespace App\Modules\Notification\Contracts;

use App\Modules\Notification\Support\DueItem;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/**
 * A domain object that can produce due-date items for reminders.
 *
 * Each payable module (Recurring, Debt, Investment, Goal, ...) provides
 * one adapter. The ReminderService fans in across adapters — no
 * cross-module tables or sync jobs.
 */
interface Remindable
{
    /**
     * @return Collection<int, DueItem>
     */
    public static function dueBetween(string $userId, Carbon $from, Carbon $to): Collection;

    public static function reminderType(): string;
}
