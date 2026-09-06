<?php

use App\Modules\Account\Controllers\AccountController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::post('accounts/{account}/restore', [AccountController::class, 'restore'])->withTrashed()->name('accounts.restore');
    Route::resource('accounts', AccountController::class)->except(['create', 'edit']);
});
