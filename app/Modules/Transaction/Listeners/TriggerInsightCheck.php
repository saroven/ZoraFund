<?php

namespace App\Modules\Transaction\Listeners;

use App\Modules\Insight\Jobs\CalculateInsightsJob;
use App\Modules\Transaction\Events\TransactionCreated;
use App\Modules\Transaction\Events\TransactionDeleted;
use App\Modules\Transaction\Events\TransactionUpdated;
use Illuminate\Contracts\Events\ShouldHandleEventsAfterCommit;
use Illuminate\Contracts\Queue\ShouldQueue;

class TriggerInsightCheck implements ShouldHandleEventsAfterCommit, ShouldQueue
{
    public string $queue = 'insights';

    public function handle(TransactionCreated|TransactionUpdated|TransactionDeleted $event): void
    {
        CalculateInsightsJob::dispatch($event->transaction->user_id)
            ->delay(now()->addMinutes(5));
    }
}
