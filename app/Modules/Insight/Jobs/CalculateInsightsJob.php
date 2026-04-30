<?php

namespace App\Modules\Insight\Jobs;

use App\Modules\Insight\Services\InsightEngine;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class CalculateInsightsJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(
        public string $userId
    ) {
        $this->onQueue('insights');
    }

    public function handle(InsightEngine $engine): void
    {
        $engine->analyze($this->userId);
    }
}
