<?php

use App\Modules\User\Controllers\Api\V1\AuthApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Public routes (throttled by api.auth)
    Route::middleware('throttle:api.auth')->group(function () {
        Route::post('/auth/register', [AuthApiController::class, 'register'])->name('api.v1.auth.register');
        Route::post('/auth/login', [AuthApiController::class, 'login'])->name('api.v1.auth.login');
        Route::post('/auth/google', [AuthApiController::class, 'googleLogin'])->name('api.v1.auth.google');
        Route::post('/auth/forgot-password', [AuthApiController::class, 'forgotPassword'])->name('api.v1.auth.forgot-password');
        Route::post('/auth/reset-password', [AuthApiController::class, 'resetPassword'])->name('api.v1.auth.reset-password');
    });

    // Authenticated user & device routes
    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/auth/me', [AuthApiController::class, 'me'])->name('api.v1.auth.me');
        Route::put('/auth/profile', [AuthApiController::class, 'updateProfile'])->name('api.v1.auth.profile');
        Route::post('/auth/avatar', [AuthApiController::class, 'uploadAvatar'])->middleware('throttle:api.mutations')->name('api.v1.auth.avatar.upload');
        Route::delete('/auth/avatar', [AuthApiController::class, 'removeAvatar'])->middleware('throttle:api.mutations')->name('api.v1.auth.avatar.remove');
        Route::put('/auth/password', [AuthApiController::class, 'updatePassword'])->name('api.v1.auth.password');
        Route::delete('/auth/me', [AuthApiController::class, 'deleteAccount'])->middleware('throttle:api.mutations')->name('api.v1.auth.delete-account');
        Route::post('/auth/email/resend', [AuthApiController::class, 'resendVerificationEmail'])->middleware('throttle:api.auth')->name('api.v1.auth.email.resend');
        Route::post('/auth/email/verify', [AuthApiController::class, 'verifyEmail'])->middleware('throttle:api.auth')->name('api.v1.auth.email.verify');
        Route::post('/auth/refresh', [AuthApiController::class, 'refresh'])->name('api.v1.auth.refresh');
        Route::post('/auth/logout', [AuthApiController::class, 'logout'])->name('api.v1.auth.logout');
        Route::post('/auth/logout-all', [AuthApiController::class, 'logoutAll'])->name('api.v1.auth.logout-all');
        Route::post('/auth/devices', [AuthApiController::class, 'registerDevice'])->name('api.v1.auth.devices');
    });
});
