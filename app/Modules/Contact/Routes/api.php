<?php

use App\Modules\Contact\Controllers\Api\V1\ContactApiController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1/contacts')->middleware(['auth:sanctum', 'verified.api', 'throttle:api'])->group(function () {
    Route::get('/', [ContactApiController::class, 'index'])->name('api.v1.contacts.index');
    Route::post('/', [ContactApiController::class, 'store'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.contacts.store');
    Route::get('/{contact}', [ContactApiController::class, 'show'])->name('api.v1.contacts.show');
    Route::put('/{contact}', [ContactApiController::class, 'update'])->middleware(['throttle:api.mutations', 'idempotent'])->name('api.v1.contacts.update');
    Route::delete('/{contact}', [ContactApiController::class, 'destroy'])->middleware('throttle:api.mutations')->name('api.v1.contacts.destroy');
});
