<?php

use App\Modules\Insight\Controllers\InsightController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('insights', [InsightController::class, 'index'])->name('insights.index');
    Route::patch('insights/{insight}/read', [InsightController::class, 'markAsRead'])->name('insights.read');
    Route::delete('insights/{insight}', [InsightController::class, 'destroy'])->name('insights.destroy');
});
