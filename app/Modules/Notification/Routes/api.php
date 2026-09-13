<?php

use App\Modules\Notification\Controllers\Api\V1\NotificationApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/notifications')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [NotificationApiController::class, 'index'])->name('api.v1.notifications.index');
    Route::patch('/{id}/read', [NotificationApiController::class, 'markAsRead'])->name('api.v1.notifications.read');
    Route::post('/read-all', [NotificationApiController::class, 'markAllAsRead'])->name('api.v1.notifications.read-all');
    Route::post('/test-push', [NotificationApiController::class, 'testPush'])->name('api.v1.notifications.test-push');
    Route::delete('/{id}', [NotificationApiController::class, 'destroy'])->name('api.v1.notifications.destroy');
    Route::get('/rules', [NotificationApiController::class, 'rules'])->name('api.v1.notifications.rules');
    Route::put('/rules', [NotificationApiController::class, 'updateRules'])->name('api.v1.notifications.update-rules');
});
