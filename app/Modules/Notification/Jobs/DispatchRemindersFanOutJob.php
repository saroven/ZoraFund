<?php

namespace App\Modules\Notification\Jobs;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class DispatchRemindersFanOutJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function handle(): void
    {
        // No status scope: users table carries no such column, and the
        // per-user job already skips accounts without a usable email.
        User::query()->chunkById(100, function ($users) {
            foreach ($users as $user) {
                CalculateUserRemindersJob::dispatch($user->id);
            }
        });
    }
}
