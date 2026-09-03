<?php

use App\Modules\Debt\Controllers\DebtController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::resource('debts', DebtController::class)->except(['create', 'show', 'edit']);
    Route::post('debts/{debt}/payment', [DebtController::class, 'makePayment'])->name('debts.payment');
});
