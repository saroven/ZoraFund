<?php

use App\Modules\Report\Controllers\Api\V1\DashboardApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/dashboard', DashboardApiController::class)->name('api.v1.dashboard');
});
