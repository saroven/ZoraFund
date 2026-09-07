<?php

use App\Modules\Investment\Controllers\CorporateActionController;
use App\Modules\Investment\Controllers\FixedIncomeController;
use App\Modules\Investment\Controllers\InvestmentController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified', 'feature:investments'])->group(function () {
    // Investment overview & pages
    Route::get('investments', [InvestmentController::class, 'index'])->name('investments.index');
    Route::get('investments/holdings', [InvestmentController::class, 'holdings'])->name('investments.holdings');
    Route::get('investments/trades', [InvestmentController::class, 'trades'])->name('investments.trades');
    Route::get('investments/income', [CorporateActionController::class, 'index'])->name('investments.income');
    Route::get('investments/fixed', [FixedIncomeController::class, 'index'])->name('investments.fixed');
    Route::get('investments/import', [InvestmentController::class, 'importPage'])->name('investments.import');
    Route::get('investments/settings', [InvestmentController::class, 'settings'])->name('investments.settings');
    Route::get('investments/export', [InvestmentController::class, 'export'])->name('investments.export');
    Route::get('investments/tax-statement', [InvestmentController::class, 'exportTaxReportHtml'])->name('investments.tax-statement');

    Route::get('investments/{brokerageAccount}', [InvestmentController::class, 'show'])
        ->whereUuid('brokerageAccount')
        ->name('investments.show');
    Route::post('investments/accounts', [InvestmentController::class, 'storeAccount'])->name('investments.accounts.store');

    // Trades
    Route::post('investments/trades', [InvestmentController::class, 'trade'])->name('investments.trades.store');
    Route::post('investments/trades/{trade}/void', [InvestmentController::class, 'voidTrade'])->name('investments.trades.void');

    // Instruments & prices
    Route::patch('investments/instruments/{instrument}', [InvestmentController::class, 'updateInstrument'])->name('investments.instruments.update');
    Route::post('investments/prices', [InvestmentController::class, 'storePrice'])->name('investments.prices.store');
    Route::patch('investments/config', [InvestmentController::class, 'updateConfig'])->name('investments.config.update');

    // Import
    Route::post('investments/import', [InvestmentController::class, 'import'])->name('investments.import.store');

    // Corporate actions & IPO
    Route::post('investments/actions', [CorporateActionController::class, 'store'])->name('investments.actions.store');
    Route::post('investments/ipos', [CorporateActionController::class, 'storeIpo'])->name('investments.ipos.store');
    Route::post('investments/ipos/{ipo}/allot', [CorporateActionController::class, 'allotIpo'])->name('investments.ipos.allot');
    Route::post('investments/ipos/{ipo}/refund', [CorporateActionController::class, 'refundIpo'])->name('investments.ipos.refund');

    // Fixed income
    Route::post('investments/fixed', [FixedIncomeController::class, 'store'])->name('investments.fixed.store');
    Route::post('investments/fixed/{fixedIncome}/mature', [FixedIncomeController::class, 'mature'])->name('investments.fixed.mature');
});
