<?php

use App\Modules\Recurring\Controllers\RecurringTransactionController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::resource('recurring', RecurringTransactionController::class)->except(['create', 'show', 'edit']);
    Route::post('recurring/{recurring}/settle', [RecurringTransactionController::class, 'settle'])->name('recurring.settle');
    Route::post('recurring/{recurring}/toggle-status', [RecurringTransactionController::class, 'toggleStatus'])->name('recurring.toggle-status');
});
