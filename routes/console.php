<?php

use App\Modules\Insight\Jobs\DispatchInsightsFanOutJob;
use App\Modules\Insight\Models\Insight;
use App\Modules\Notification\Jobs\DispatchRemindersFanOutJob;
use App\Modules\Notification\Jobs\PruneNotificationsJob;
use App\Modules\Recurring\Jobs\ProcessRecurringTransactionsJob;
use App\Modules\Snapshot\Jobs\GenerateDailySnapshotJob;
use App\Modules\Snapshot\Models\Snapshot;
use Illuminate\Support\Facades\Schedule;

// Generate daily snapshots at midnight
Schedule::job(new GenerateDailySnapshotJob)->dailyAt('00:00')
    ->name('generate-daily-snapshots')
    ->withoutOverlapping();

// Calculate insights for all users at 1 AM
Schedule::job(new DispatchInsightsFanOutJob)->dailyAt('01:00')
    ->name('calculate-insights')
    ->withoutOverlapping();

// Auto-record due recurring transactions at 2 AM
Schedule::job(new ProcessRecurringTransactionsJob)->dailyAt('02:00')
    ->name('process-recurring-transactions')
    ->withoutOverlapping();

// Build due-date notifications (database + digest mail) at 6 AM
Schedule::job(new DispatchRemindersFanOutJob)->dailyAt('06:00')
    ->name('dispatch-reminders')
    ->withoutOverlapping();

// Prune old models (Snapshots, Insights) at 3 AM
Schedule::command('model:prune', [
    '--model' => [Snapshot::class, Insight::class],
])->dailyAt('03:00')->name('prune-models');

// Prune read/old inbox notifications at 3:30 AM
Schedule::job(new PruneNotificationsJob)->dailyAt('03:30')
    ->name('prune-notifications')
    ->withoutOverlapping();

// Dispatch monthly stale subscription audit digest at 8 AM on the 1st of the month
Schedule::command('recurring:stale-audit-digest')->monthlyOn(1, '08:00')
    ->name('dispatch-stale-subscription-audit')
    ->withoutOverlapping();

