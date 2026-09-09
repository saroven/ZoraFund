<?php

use App\Modules\Transaction\Controllers\TransactionController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('transactions/export', [TransactionController::class, 'export'])->name('transactions.export');
    Route::get('transactions/sample-csv', [TransactionController::class, 'sampleCsv'])->name('transactions.sample-csv');
    Route::post('transactions/import', [TransactionController::class, 'import'])->name('transactions.import');
    Route::delete('transactions/{transaction}/receipt', [TransactionController::class, 'destroyReceipt'])->name('transactions.receipt.destroy');
    Route::resource('transactions', TransactionController::class);
    Route::post('categories', [TransactionController::class, 'storeCategory'])->name('categories.store');
    Route::delete('categories/{category}', [TransactionController::class, 'destroyCategory'])->name('categories.destroy');
});
