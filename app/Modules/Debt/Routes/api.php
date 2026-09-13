<?php

use App\Modules\Debt\Controllers\Api\V1\DebtApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/debts')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [DebtApiController::class, 'index'])->name('api.v1.debts.index');
    Route::post('/', [DebtApiController::class, 'store'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.debts.store');
    Route::get('/simulation', [DebtApiController::class, 'simulation'])->middleware('throttle:api.heavy')->name('api.v1.debts.simulation');
    Route::get('/{debt}', [DebtApiController::class, 'show'])->name('api.v1.debts.show');
    Route::put('/{debt}', [DebtApiController::class, 'update'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.debts.update');
    Route::delete('/{debt}', [DebtApiController::class, 'destroy'])->middleware('throttle:api.mutations')->name('api.v1.debts.destroy');
    Route::post('/{debt}/payments', [DebtApiController::class, 'recordPayment'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.debts.payments');
});
