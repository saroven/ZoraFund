<?php

use App\Http\Controllers\Api\V1\AppConfigController;
use App\Http\Controllers\Api\V1\SyncApiController;
use Illuminate\Support\Facades\Route;

Route::get('/ping', function () {
    return response()->json([
        'success' => true,
        'message' => 'ZoraFund API is operational.',
        'data' => [
            'app' => config('app.name', 'ZoraFund'),
            'version' => '1.0.0',
            'api_version' => 'v1',
            'time' => now()->toIso8601String(),
        ],
        'meta' => [
            'timestamp' => now()->toIso8601String(),
            'version' => 'v1',
        ],
        'errors' => null,
    ]);
});

Route::get('/v1/app/config', AppConfigController::class)->middleware('throttle:api')->name('api.v1.app.config');

Route::prefix('v1/sync')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [SyncApiController::class, 'delta'])->name('api.v1.sync.delta');
    Route::post('/batch', [SyncApiController::class, 'batch'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.sync.batch');
});
