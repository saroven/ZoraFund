<?php

use App\Modules\Lending\Controllers\LendingController;
use Illuminate\Support\Facades\Route;

Route::prefix('lendings')->middleware(['auth', 'verified'])->group(function () {
    Route::get('/', [LendingController::class, 'index'])->name('lendings.index');
    Route::post('/', [LendingController::class, 'store'])->name('lendings.store');
    Route::put('/{lending}', [LendingController::class, 'update'])->name('lendings.update');
    Route::delete('/{lending}', [LendingController::class, 'destroy'])->name('lendings.destroy');
    Route::post('/{lending}/top-up', [LendingController::class, 'topUp'])->name('lendings.top-up');
    Route::post('/{lending}/repayments', [LendingController::class, 'recordRepayment'])->name('lendings.repayment');
    Route::post('/{lending}/write-off', [LendingController::class, 'writeOff'])->name('lendings.write-off');
});
