<?php

use App\Modules\Transaction\Controllers\TransactionController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::resource('transactions', TransactionController::class);
    Route::post('categories', [TransactionController::class, 'storeCategory'])->name('categories.store');
});
