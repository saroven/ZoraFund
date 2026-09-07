<?php

namespace App\Modules\BillReminder\Jobs;

use App\Modules\BillReminder\Models\BillReminder;
use App\Modules\BillReminder\Notifications\BillReminderNotification;
use App\Modules\BillReminder\Services\BillReminderService;
use App\Modules\User\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Queue\Middleware\WithoutOverlapping;
use Illuminate\Support\Facades\Log;

class SendBillRemindersJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct()
    {
        $this->onQueue('default');
    }

    public function middleware(): array
    {
        return [new WithoutOverlapping()];
    }

    public function handle(): void
    {
        $reminderService = new BillReminderService();

        // Sync reminders from recurring transactions for all active users
        $users = User::where('is_active', true)->pluck('id');

        foreach ($users as $userId) {
            auth()->loginUsingId($userId);
            $reminderService->syncFromRecurring();
        }

        // Find reminders that need notification
        $toNotify = collect();

        foreach ($users as $userId) {
            auth()->loginUsingId($userId);
            $reminders = $reminderService->getRemindersToNotify();
            $toNotify = $toNotify->merge($reminders);
        }

        $sentCount = 0;

        foreach ($toNotify as $reminder) {
            try {
                $user = User::find($reminder->user_id);

                if ($user && $user->email) {
                    $user->notify(new BillReminderNotification($reminder));
                    $reminder->update(['last_notified_at' => now()]);
                    $sentCount++;
                }
            } catch (\Throwable $e) {
                Log::error("Failed to send bill reminder notification for reminder {$reminder->id}: " . $e->getMessage());
            }
        }

        Log::info("Sent {$sentCount} bill reminder notifications.");
    }
}
