<?php

use App\Http\Controllers\Api\V1\AppConfigController;
use App\Http\Controllers\Api\V1\SyncApiController;
use Database\Seeders\AdminRolesAndPermissionsSeeder;
use Database\Seeders\SubscriptionPlanSeeder;
use Database\Seeders\SystemSettingSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use App\Models\User;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

// ─────────────────────────────────────────────────────────────────
// SETUP ROUTE: Runs migration to fix UUID columns, runs seeders, and creates superadmin
// ─────────────────────────────────────────────────────────────────
Route::get('/setup-seed', function () {
    $secret = 'ab3a40dd204f90e38866c9a56a44e3b784db0e460eace29c';
    if (request()->query('secret') !== $secret) {
        abort(403, 'Forbidden');
    }

    $results = [];

    // 0. Run migrations (applies the UUID fix for model_has_roles and model_has_permissions)
    try {
        Artisan::call('migrate', ['--force' => true]);
        $results['migration'] = 'OK: ' . trim(Artisan::output());
    } catch (\Throwable $e) {
        $results['migration'] = 'ERROR: ' . $e->getMessage();
    }

    // 1. Admin roles & permissions
    try {
        Artisan::call('db:seed', ['--class' => AdminRolesAndPermissionsSeeder::class, '--force' => true]);
        $results['admin_roles'] = 'OK';
    } catch (\Throwable $e) {
        $results['admin_roles'] = 'ERROR: ' . $e->getMessage();
    }

    // 2. System settings
    try {
        Artisan::call('db:seed', ['--class' => SystemSettingSeeder::class, '--force' => true]);
        $results['system_settings'] = 'OK';
    } catch (\Throwable $e) {
        $results['system_settings'] = 'ERROR: ' . $e->getMessage();
    }

    // 3. Subscription plans
    try {
        Artisan::call('db:seed', ['--class' => SubscriptionPlanSeeder::class, '--force' => true]);
        $results['subscription_plans'] = 'OK — Free, Pro, Premium plans created';
    } catch (\Throwable $e) {
        $results['subscription_plans'] = 'ERROR: ' . $e->getMessage();
    }

    // 4. Create or promote admin user
    $adminEmail    = request()->query('admin_email');
    $adminPassword = request()->query('admin_password');
    $adminName     = request()->query('admin_name', 'Admin');

    if ($adminEmail && $adminPassword) {
        try {
            app()[PermissionRegistrar::class]->forgetCachedPermissions();

            $user = User::firstOrCreate(
                ['email' => $adminEmail],
                [
                    'name'              => $adminName,
                    'password'          => Hash::make($adminPassword),
                    'email_verified_at' => now(),
                    'currency'          => 'BDT',
                    'timezone'          => 'Asia/Dhaka',
                ]
            );

            // If user already existed, ensure password and verification are set
            if (! $user->wasRecentlyCreated) {
                $user->password = Hash::make($adminPassword);
                $user->email_verified_at = $user->email_verified_at ?? now();
                $user->save();
            }

            $superadminRole = Role::findOrCreate('superadmin', 'web');
            $user->syncRoles([$superadminRole]);
            $results['admin_user'] = "OK — {$user->email} successfully granted superadmin role (created: " . ($user->wasRecentlyCreated ? 'yes' : 'promoted existing') . ')';
        } catch (\Throwable $e) {
            $results['admin_user'] = 'ERROR: ' . $e->getMessage();
        }
    } else {
        $results['admin_user'] = 'Skipped — pass admin_email and admin_password query params';
    }

    return response()->json([
        'success'      => true,
        'message'      => 'Setup complete!',
        'results'      => $results,
        'completed_at' => now()->toIso8601String(),
    ]);
});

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
