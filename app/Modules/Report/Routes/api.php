<?php

use App\Modules\Report\Controllers\Api\V1\DashboardApiController;
use App\Modules\Report\Controllers\Api\V1\ReportApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/dashboard', DashboardApiController::class)->name('api.v1.dashboard');
    Route::get('/reports/financial-position', [ReportApiController::class, 'financialPosition'])->name('api.v1.reports.financial_position');
    Route::get('/reports/tax-valuation', [ReportApiController::class, 'taxValuation'])->name('api.v1.reports.tax_valuation');
    Route::get('/reports/export-transactions', [ReportApiController::class, 'exportTransactions'])->name('api.v1.reports.export_transactions');
});
