<?php

use App\Modules\Transaction\Controllers\Api\V1\CategoryApiController;
use App\Modules\Transaction\Controllers\Api\V1\TransactionApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    // Transactions
    Route::get('/transactions', [TransactionApiController::class, 'index'])->name('api.v1.transactions.index');
    Route::post('/transactions', [TransactionApiController::class, 'store'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.transactions.store');
    Route::get('/transactions/summary', [TransactionApiController::class, 'summary'])->name('api.v1.transactions.summary');
    Route::get('/transactions/tags', [TransactionApiController::class, 'tags'])->name('api.v1.transactions.tags');
    Route::get('/transactions/{transaction}', [TransactionApiController::class, 'show'])->name('api.v1.transactions.show');
    Route::put('/transactions/{transaction}', [TransactionApiController::class, 'update'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.transactions.update');
    Route::delete('/transactions/{transaction}', [TransactionApiController::class, 'destroy'])->middleware('throttle:api.mutations')->name('api.v1.transactions.destroy');
    Route::post('/transactions/{transaction}/receipt', [TransactionApiController::class, 'uploadReceipt'])->middleware('throttle:api.mutations')->name('api.v1.transactions.receipt.upload');
    Route::delete('/transactions/{transaction}/receipt', [TransactionApiController::class, 'deleteReceipt'])->middleware('throttle:api.mutations')->name('api.v1.transactions.receipt.destroy');

    // Categories
    Route::get('/categories', [CategoryApiController::class, 'index'])->name('api.v1.categories.index');
    Route::post('/categories', [CategoryApiController::class, 'store'])->middleware('throttle:api.mutations')->name('api.v1.categories.store');
    Route::delete('/categories/{category}', [CategoryApiController::class, 'destroy'])->middleware('throttle:api.mutations')->name('api.v1.categories.destroy');
});
