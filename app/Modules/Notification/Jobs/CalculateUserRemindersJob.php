<?php

namespace App\Modules\Notification\Jobs;

use App\Modules\Notification\Services\ReminderService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\Middleware\WithoutOverlapping;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class CalculateUserRemindersJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public string $userId)
    {
        $this->onQueue('default');
    }

    public function middleware(): array
    {
        return [(new WithoutOverlapping($this->userId))->releaseAfter(60)];
    }

    public function handle(ReminderService $reminders): void
    {
        try {
            $created = $reminders->buildAndNotify($this->userId);
            Log::info("Reminders built for user {$this->userId}: {$created} new.");
        } catch (\Throwable $e) {
            Log::error("Reminder build failed for user {$this->userId}: ".$e->getMessage());
            throw $e;
        }
    }
}
