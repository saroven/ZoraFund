<?php

use App\Modules\Investment\Controllers\InvestmentController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('investments/holdings/{type}/{symbol}', [InvestmentController::class, 'showGrouped'])
        ->where('symbol', '[^/]+')
        ->name('investments.holdings.show');
    Route::post('investments/{investment}/restore', [InvestmentController::class, 'restore'])
        ->withTrashed()
        ->name('investments.restore');
    Route::resource('investments', InvestmentController::class)->except(['create', 'edit']);
});
