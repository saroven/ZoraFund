<?php

use App\Modules\HealthScore\Controllers\HealthScoreController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/health-score')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [HealthScoreController::class, 'score'])->name('api.v1.health-score');
    Route::get('/diagnostics', [HealthScoreController::class, 'diagnostics'])->name('api.v1.health-score.diagnostics');
    Route::get('/history', [HealthScoreController::class, 'history'])->name('api.v1.health-score.history');
});
