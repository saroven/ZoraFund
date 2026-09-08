<?php

namespace App\Modules\Insight\Jobs;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class DispatchInsightsFanOutJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function handle(): void
    {
        User::chunkById(100, function ($users) {
            foreach ($users as $user) {
                CalculateInsightsJob::dispatch($user->id);
            }
        });
    }
}
