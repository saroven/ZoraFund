<?php

use App\Modules\Transaction\Controllers\TransactionController;
use App\Modules\Transaction\Controllers\RecurringRuleController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('transactions/export', [TransactionController::class, 'export'])->name('transactions.export');
    Route::get('transactions/sample-csv', [TransactionController::class, 'sampleCsv'])->name('transactions.sample-csv');
    Route::post('transactions/import', [TransactionController::class, 'import'])->name('transactions.import');
    Route::resource('transactions', TransactionController::class);
    Route::post('categories', [TransactionController::class, 'storeCategory'])->name('categories.store');
    Route::delete('categories/{category}', [TransactionController::class, 'destroyCategory'])->name('categories.destroy');

    // Recurring Rules Manager
    Route::post('recurring-rules', [RecurringRuleController::class, 'store'])->name('recurring-rules.store');
    Route::put('recurring-rules/{recurringRule}', [RecurringRuleController::class, 'update'])->name('recurring-rules.update');
    Route::patch('recurring-rules/{recurringRule}/toggle', [RecurringRuleController::class, 'toggle'])->name('recurring-rules.toggle');
    Route::post('recurring-rules/{recurringRule}/post-now', [RecurringRuleController::class, 'postNow'])->name('recurring-rules.post-now');
    Route::delete('recurring-rules/{recurringRule}', [RecurringRuleController::class, 'destroy'])->name('recurring-rules.destroy');
});
