<?php

use App\Modules\Recurring\Controllers\Api\V1\RecurringApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/recurring')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [RecurringApiController::class, 'index'])->name('api.v1.recurring.index');
    Route::get('/audit', [RecurringApiController::class, 'audit'])->name('api.v1.recurring.audit');
    Route::post('/audit/pause-stale', [RecurringApiController::class, 'pauseStale'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.recurring.audit.pause-stale');
    Route::post('/', [RecurringApiController::class, 'store'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.recurring.store');
    Route::get('/{recurring}', [RecurringApiController::class, 'show'])->name('api.v1.recurring.show');
    Route::put('/{recurring}', [RecurringApiController::class, 'update'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.recurring.update');
    Route::delete('/{recurring}', [RecurringApiController::class, 'destroy'])->middleware('throttle:api.mutations')->name('api.v1.recurring.destroy');
    Route::patch('/{recurring}/toggle', [RecurringApiController::class, 'toggle'])->middleware('throttle:api.mutations')->name('api.v1.recurring.toggle');
    Route::post('/{recurring}/settle', [RecurringApiController::class, 'settle'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.recurring.settle');
    Route::get('/{recurring}/history', [RecurringApiController::class, 'history'])->name('api.v1.recurring.history');
});
