<?php

use App\Modules\Goal\Controllers\GoalController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth', 'verified'])->group(function () {
    Route::resource('goals', GoalController::class)->except(['create', 'show', 'edit']);
});
