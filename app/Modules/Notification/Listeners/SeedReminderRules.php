<?php

namespace App\Modules\Notification\Listeners;

use App\Modules\Notification\Services\ReminderService;
use Illuminate\Auth\Events\Registered;

class SeedReminderRules
{
    public function __construct(private ReminderService $reminders) {}

    public function handle(Registered $event): void
    {
        $this->reminders->ensureDefaultRules($event->user->id);
    }
}
