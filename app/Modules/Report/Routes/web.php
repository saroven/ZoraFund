<?php

use App\Modules\Report\Controllers\DashboardController;
use App\Modules\Report\Controllers\DataExportController;
use App\Modules\Report\Controllers\ReportController;
use App\Modules\Report\Controllers\ReportExportController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');
    Route::get('/reports', [ReportController::class, 'index'])->name('reports.index');

    // CSV & Audited Statement Export Routes
    Route::get('/reports/export/transactions', [ReportExportController::class, 'exportTransactions'])->name('reports.export.transactions');
    Route::get('/reports/export/debts', [ReportExportController::class, 'exportDebts'])->name('reports.export.debts');
    Route::get('/reports/print/statement', [ReportExportController::class, 'printStatement'])->name('reports.print.statement');
    Route::get('/reports/print/tax-certificate', [ReportExportController::class, 'printTaxCertificate'])->name('reports.print.tax-certificate');
    Route::get('/reports/export/budget-performance', [ReportExportController::class, 'exportBudgetPerformance'])->name('reports.export.budget-performance');
    Route::get('/reports/export/goals-progress', [ReportExportController::class, 'exportGoalsProgress'])->name('reports.export.goals-progress');

    // Full Data Export (GDPR / Data Portability)
    Route::get('/account/export-data', [DataExportController::class, 'export'])->name('account.export-data');
});
