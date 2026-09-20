<?php

use App\Modules\Account\Controllers\Api\V1\AccountApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/accounts')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [AccountApiController::class, 'index'])->name('api.v1.accounts.index');
    Route::post('/', [AccountApiController::class, 'store'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.accounts.store');
    Route::get('/trashed', [AccountApiController::class, 'trashed'])->name('api.v1.accounts.trashed');
    Route::get('/{account}', [AccountApiController::class, 'show'])->name('api.v1.accounts.show');
    Route::put('/{account}', [AccountApiController::class, 'update'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.accounts.update');
    Route::delete('/{account}', [AccountApiController::class, 'destroy'])->middleware('throttle:api.mutations')->name('api.v1.accounts.destroy');
    Route::post('/{account}/reconcile', [AccountApiController::class, 'reconcile'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.accounts.reconcile');
    Route::post('/{id}/restore', [AccountApiController::class, 'restore'])->middleware('throttle:api.mutations')->name('api.v1.accounts.restore');
});
