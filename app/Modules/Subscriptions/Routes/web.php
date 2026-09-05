<?php

use App\Modules\Subscriptions\Controllers\SubscriptionController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    // Named `subscriptions` (not `recurring`) to avoid collision with
    // the legacy transaction-automation `recurring-rules.*` routes.
    Route::resource('subscriptions', SubscriptionController::class)->except(['create', 'show', 'edit']);
    Route::post('subscriptions/{subscription}/mark-paid', [SubscriptionController::class, 'markPaid'])->name('subscriptions.mark-paid');
    Route::post('subscriptions/{subscription}/toggle-status', [SubscriptionController::class, 'toggleStatus'])->name('subscriptions.toggle-status');
});
