<?php

use App\Modules\Insight\Controllers\Api\V1\InsightApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/insights')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [InsightApiController::class, 'index'])->name('api.v1.insights.index');
    Route::patch('/{insight}/read', [InsightApiController::class, 'markAsRead'])->name('api.v1.insights.read');
    Route::post('/mark-all-read', [InsightApiController::class, 'markAllAsRead'])->name('api.v1.insights.mark-all-read');
    Route::delete('/{insight}', [InsightApiController::class, 'destroy'])->name('api.v1.insights.destroy');
});
