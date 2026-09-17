<?php

use App\Modules\Budget\Controllers\Api\V1\BudgetApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/budgets')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [BudgetApiController::class, 'index'])->name('api.v1.budgets.index');
    Route::post('/', [BudgetApiController::class, 'store'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.budgets.store');
    Route::get('/category/{categoryId}', [BudgetApiController::class, 'showByCategory'])->name('api.v1.budgets.category');
    Route::get('/{id}', [BudgetApiController::class, 'show'])->name('api.v1.budgets.show');
    Route::delete('/{budget}', [BudgetApiController::class, 'destroy'])->middleware('throttle:api.mutations')->name('api.v1.budgets.destroy');
});
