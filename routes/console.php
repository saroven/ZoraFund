<?php

use Illuminate\Support\Facades\Schedule;
use App\Modules\Snapshot\Jobs\GenerateDailySnapshotJob;
use App\Modules\Recurring\Jobs\ProcessRecurringTransactionsJob;
use App\Modules\Insight\Jobs\DispatchInsightsFanOutJob;
use App\Modules\Snapshot\Models\Snapshot;
use App\Modules\Insight\Models\Insight;

// Generate daily snapshots at midnight
Schedule::job(new GenerateDailySnapshotJob)->dailyAt('00:00')
    ->name('generate-daily-snapshots')
    ->withoutOverlapping();

// Calculate daily interest accruals for investments at 00:05
Schedule::call(function () {
    app(\App\Modules\Investment\Services\AccrualEngineService::class)->processDailyAccruals();
})->dailyAt('00:05')->name('process-daily-accruals');

// Calculate insights for all users at 1 AM
Schedule::job(new DispatchInsightsFanOutJob)->dailyAt('01:00')
    ->name('calculate-insights')
    ->withoutOverlapping();

// Auto-record due recurring transactions at 2 AM
Schedule::job(new ProcessRecurringTransactionsJob)->dailyAt('02:00')
    ->name('process-recurring-transactions')
    ->withoutOverlapping();

// Prune old models (Snapshots, Insights) at 3 AM
Schedule::command('model:prune', [
    '--model' => [Snapshot::class, Insight::class],
])->dailyAt('03:00')->name('prune-models');
