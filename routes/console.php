<?php

use Illuminate\Support\Facades\Schedule;
use App\Modules\Snapshot\Jobs\GenerateDailySnapshotJob;
use App\Modules\Insight\Jobs\CalculateInsightsJob;
use App\Modules\Transaction\Jobs\ProcessRecurringTransactionsJob;
use App\Models\User;

// Generate daily snapshots at midnight
Schedule::job(new GenerateDailySnapshotJob)->dailyAt('00:00')
    ->name('generate-daily-snapshots')
    ->withoutOverlapping();

// Calculate insights for all users at 1 AM
Schedule::call(function () {
    User::chunk(100, function ($users) {
        foreach ($users as $user) {
            CalculateInsightsJob::dispatch($user->id);
        }
    });
})->dailyAt('01:00')
    ->name('calculate-insights')
    ->withoutOverlapping();

// Process automated recurring transactions at 2 AM
Schedule::job(new ProcessRecurringTransactionsJob)->dailyAt('02:00')
    ->name('process-recurring-transactions')
    ->withoutOverlapping();
