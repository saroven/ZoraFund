<?php

use App\Modules\Recurring\Controllers\RecurringTransactionController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::post('recurring/audit/pause-stale', [RecurringTransactionController::class, 'pauseStale'])->name('recurring.audit.pause-stale');
    Route::resource('recurring', RecurringTransactionController::class)->except(['create', 'show', 'edit']);
    Route::post('recurring/{recurring}/settle', [RecurringTransactionController::class, 'settle'])->name('recurring.settle');
    Route::get('recurring/{recurring}/history', [RecurringTransactionController::class, 'history'])->name('recurring.history');
    Route::patch('recurring/{recurring}/toggle-status', [RecurringTransactionController::class, 'toggleStatus'])->name('recurring.toggle-status');
});
