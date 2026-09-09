<?php

namespace App\Modules\HealthScore\Jobs;

use App\Models\User;
use App\Modules\HealthScore\Services\HealthScoreService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class GenerateDailyHealthScoreSnapshotJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct()
    {
        $this->onQueue('snapshots');
    }

    public function handle(HealthScoreService $healthScoreService): void
    {
        // Generate daily health score snapshots for all active users
        User::chunk(100, function ($users) use ($healthScoreService) {
            foreach ($users as $user) {
                $healthScoreService->recordSnapshot($user);
            }
        });
    }
}
