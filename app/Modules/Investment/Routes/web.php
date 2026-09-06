<?php

use App\Modules\Investment\Controllers\InvestmentController;
use App\Modules\Investment\Controllers\InvestmentSaleController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('investments/holdings/{type}/{symbol}', [InvestmentController::class, 'showGrouped'])
        ->where('symbol', '[^/]+')
        ->name('investments.holdings.show');
    Route::post('investments/{investment}/restore', [InvestmentController::class, 'restore'])
        ->withTrashed()
        ->name('investments.restore');
    Route::post('investments/{investment}/sales', [InvestmentSaleController::class, 'store'])
        ->name('investments.sales.store');
    Route::get('investments/{investment}/sales', [InvestmentSaleController::class, 'index'])
        ->name('investments.sales.index');
    Route::delete('investment-sales/{sale}', [InvestmentSaleController::class, 'destroy'])
        ->name('investment-sales.destroy');
    Route::resource('investments', InvestmentController::class)->except(['create', 'edit']);
});
