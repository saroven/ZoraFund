<?php

use App\Modules\Goal\Controllers\Api\V1\GoalApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/goals')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [GoalApiController::class, 'index'])->name('api.v1.goals.index');
    Route::post('/', [GoalApiController::class, 'store'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.goals.store');
    Route::get('/{goal}', [GoalApiController::class, 'show'])->name('api.v1.goals.show');
    Route::put('/{goal}', [GoalApiController::class, 'update'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.goals.update');
    Route::delete('/{goal}', [GoalApiController::class, 'destroy'])->middleware('throttle:api.mutations')->name('api.v1.goals.destroy');
    Route::post('/{goal}/deposit', [GoalApiController::class, 'deposit'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.goals.deposit');
    Route::post('/{goal}/withdraw', [GoalApiController::class, 'withdraw'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.goals.withdraw');
});
