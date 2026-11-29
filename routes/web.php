<?php

use App\Http\Controllers\Api\DocsController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QuickSearchController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome', [
        'canLogin' => Route::has('login'),
        'canRegister' => Route::has('register'),
        'laravelVersion' => Application::VERSION,
        'phpVersion' => PHP_VERSION,
    ]);
});

Route::get('/download', function () {
    return Inertia::render('Download');
})->name('download');

// Dashboard route is registered via Report module routes

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/quick-search', [QuickSearchController::class, 'search'])
        ->middleware('throttle:30,1')
        ->name('quick-search');
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::post('/profile/avatar', [ProfileController::class, 'updateAvatar'])->name('profile.avatar.update');
    Route::delete('/profile/avatar', [ProfileController::class, 'removeAvatar'])->name('profile.avatar.remove');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

Route::get('/.well-known/assetlinks.json', function () {
    return response()->json([
        [
            'relation' => ['delegate_permission/common.handle_all_urls'],
            'target' => [
                'namespace' => 'android_app',
                'package_name' => config('app.android_package_name', 'com.zorafund.app'),
                'sha256_cert_fingerprints' => [
                    config('app.android_sha256_cert', 'FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C'),
                ],
            ],
        ],
    ]);
});

Route::get('/docs/api', [DocsController::class, 'ui'])->name('api.docs.ui');
Route::get('/docs/openapi.json', [DocsController::class, 'json'])->name('api.docs.json');
Route::get('/docs/openapi.yaml', [DocsController::class, 'yaml'])->name('api.docs.yaml');

require __DIR__.'/auth.php';
