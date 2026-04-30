<?php

namespace App\Modules\Snapshot\Jobs;

use App\Models\User;
use App\Modules\Snapshot\Services\SnapshotService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class GenerateDailySnapshotJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct()
    {
        $this->onQueue('snapshots');
    }

    public function handle(SnapshotService $snapshotService): void
    {
        // Generate snapshots for all users
        User::chunk(100, function ($users) use ($snapshotService) {
            foreach ($users as $user) {
                $snapshotService->generateDaily($user->id);
            }
        });
    }
}
