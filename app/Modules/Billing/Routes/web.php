<?php

use App\Enums\AdminPermission;
use App\Modules\Billing\Controllers\SubscriptionController;
use Illuminate\Support\Facades\Route;

Route::prefix('admin')
    ->middleware(['auth', 'verified', 'throttle:60,1', 'permission:view-admin-panel'])
    ->name('admin.')
    ->group(function () {
        Route::get('/subscriptions', [SubscriptionController::class, 'index'])
            ->middleware('permission:'.AdminPermission::MANAGE_SUBSCRIPTIONS->value)
            ->name('subscriptions.index');

        Route::post('/subscriptions/grant', [SubscriptionController::class, 'grantUserPlan'])
            ->middleware('permission:'.AdminPermission::MANAGE_SUBSCRIPTIONS->value)
            ->name('subscriptions.grant');

        Route::post('/subscriptions/plans', [SubscriptionController::class, 'storePlan'])
            ->middleware('permission:'.AdminPermission::MANAGE_SUBSCRIPTIONS->value)
            ->name('subscriptions.plans.store');
    });
