<?php

namespace App\Modules\Transaction\Listeners;

use App\Modules\Transaction\Events\TransactionCreated;
use App\Modules\Insight\Jobs\CalculateInsightsJob;
use Illuminate\Contracts\Queue\ShouldQueue;

class TriggerInsightCheck implements ShouldQueue
{
    public string $queue = 'insights';

    public function handle(TransactionCreated $event): void
    {
        CalculateInsightsJob::dispatch($event->transaction->user_id)
            ->delay(now()->addMinutes(5));
    }
}
