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

// ─────────────────────────────────────────────────────────────────
// ONE-TIME SETUP ROUTE — REMOVE AFTER USE
// Hit: GET /api/setup-seed?secret=ab3a40dd204f90e38866c9a56a44e3b784db0e460eace29c
// Optionally create admin:
//   GET /api/setup-seed?secret=...&admin_email=you@example.com&admin_password=YourPass123&admin_name=Admin
// ─────────────────────────────────────────────────────────────────
Route::get('/setup-seed', function () {
    $secret = 'ab3a40dd204f90e38866c9a56a44e3b784db0e460eace29c';
    if (request()->query('secret') !== $secret) {
        abort(403, 'Forbidden');
    }

    $results = [];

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

    // 4. Optional: create/promote admin user
    $adminEmail    = request()->query('admin_email');
    $adminPassword = request()->query('admin_password');
    $adminName     = request()->query('admin_name', 'Admin');

    if ($adminEmail && $adminPassword) {
        try {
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

            $superadminRole = Role::where('name', 'superadmin')->first();
            if ($superadminRole) {
                $user->syncRoles(['superadmin']);
                $results['admin_user'] = "OK — {$user->email} granted superadmin role (created: " . ($user->wasRecentlyCreated ? 'yes' : 'no, existing user promoted') . ')';
            } else {
                $results['admin_user'] = 'ERROR: superadmin role not found — run roles seeder first';
            }
        } catch (\Throwable $e) {
            $results['admin_user'] = 'ERROR: ' . $e->getMessage();
        }
    } else {
        $results['admin_user'] = 'Skipped — pass admin_email and admin_password query params to create/promote admin user';
    }

    return response()->json([
        'success'      => true,
        'message'      => '✅ Setup complete! REMOVE /api/setup-seed from api.php now.',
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
