<?php

use App\Modules\Lending\Controllers\Api\V1\LendingApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/lendings')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [LendingApiController::class, 'index'])->name('api.v1.lendings.index');
    Route::post('/', [LendingApiController::class, 'store'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.lendings.store');
    Route::get('/{lending}', [LendingApiController::class, 'show'])->name('api.v1.lendings.show');
    Route::put('/{lending}', [LendingApiController::class, 'update'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.lendings.update');
    Route::delete('/{lending}', [LendingApiController::class, 'destroy'])->middleware('throttle:api.mutations')->name('api.v1.lendings.destroy');
    Route::post('/{lending}/top-up', [LendingApiController::class, 'topUp'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.lendings.top-up');
    Route::post('/{lending}/repayments', [LendingApiController::class, 'recordRepayment'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.lendings.repayment');
    Route::post('/{lending}/write-off', [LendingApiController::class, 'writeOff'])->middleware('throttle:api.mutations')->name('api.v1.lendings.write-off');
});
