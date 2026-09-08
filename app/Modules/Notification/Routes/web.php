<?php

use App\Modules\Notification\Controllers\ReminderController;
use App\Modules\Notification\Controllers\UserNotificationController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    // No standalone page: the due strip lives on Recurring/Index (single action surface).
    // The rules endpoint serves Profile › Reminders; notifications serve the bell.
    Route::patch('reminders/rules/bulk', [ReminderController::class, 'bulkUpdateRules'])->name('reminders.rules.bulk-update');
    Route::patch('reminders/rules/{rule}', [ReminderController::class, 'updateRule'])->name('reminders.rules.update');

    Route::post('notifications/read-all', [UserNotificationController::class, 'markAllAsRead'])->name('notifications.mark-all-read');
    Route::patch('notifications/{id}/read', [UserNotificationController::class, 'markAsRead'])->name('notifications.read');
    Route::delete('notifications/{id}', [UserNotificationController::class, 'destroy'])->name('notifications.destroy');
});
