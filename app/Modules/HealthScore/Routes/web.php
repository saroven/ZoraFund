<?php

use App\Modules\HealthScore\Controllers\HealthScoreController;
use Illuminate\Support\Facades\Route;

/*
 * Web routes (session-authenticated) so the Dashboard fetch() calls
 * work without needing Sanctum tokens or explicit CSRF headers.
 */
Route::middleware(['auth', 'verified'])->prefix('api')->group(function () {
    Route::get('health-score', [HealthScoreController::class, 'score'])->name('api.health-score');
    Route::get('health-score/diagnostics', [HealthScoreController::class, 'diagnostics'])->name('api.health-score.diagnostics');
    Route::get('health-score/history', [HealthScoreController::class, 'history'])->name('api.health-score.history');
});
