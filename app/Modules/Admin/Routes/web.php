<?php

use App\Modules\Admin\Controllers\AdminController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')
    ->middleware(['auth', 'throttle:60,1', 'permission:view-admin-panel'])
    ->name('admin.')
    ->group(function () {
        Route::get('/', [AdminController::class, 'index'])->name('dashboard');

        Route::get('/users', [AdminController::class, 'users'])->name('users.index');
        Route::get('/users/{user}', [AdminController::class, 'showUser'])->name('users.show');

        Route::patch('/users/{user}/suspend', [AdminController::class, 'suspend'])
            ->middleware('permission:suspend-users')
            ->name('users.suspend');

        Route::delete('/users/{user}', [AdminController::class, 'destroy'])
            ->middleware('permission:delete-users')
            ->name('users.destroy');

        Route::delete('/users/{user}/force', [AdminController::class, 'forceDelete'])
            ->middleware('permission:delete-users')
            ->name('users.force-destroy');

        Route::get('/logs', [AdminController::class, 'logs'])
            ->middleware('permission:view-activity-logs')
            ->name('logs.index');

        Route::get('/health', [AdminController::class, 'health'])
            ->middleware('permission:view-system-health')
            ->name('health.index');
    });
