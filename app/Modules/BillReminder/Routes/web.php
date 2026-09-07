<?php

use App\Modules\BillReminder\Controllers\BillReminderController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::resource('reminders', BillReminderController::class)->except(['create', 'show', 'edit']);
    Route::get('reminders/calendar', [BillReminderController::class, 'calendar'])->name('reminders.calendar');
    Route::post('reminders/{reminder}/read', [BillReminderController::class, 'markAsRead'])->name('reminders.mark-read');
    Route::post('reminders/read-all', [BillReminderController::class, 'markAllAsRead'])->name('reminders.mark-all-read');
    Route::post('reminders/sync-recurring', [BillReminderController::class, 'syncRecurring'])->name('reminders.sync-recurring');
});
