<?php

namespace Database\Seeders;

use App\Enums\AdminPermission;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class AdminRolesAndPermissionsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // Create permissions using AdminPermission enum cases as single source of truth
        $permissionModels = [];
        foreach (AdminPermission::cases() as $permissionEnum) {
            $permissionModels[] = Permission::findOrCreate($permissionEnum->value, 'web');
        }

        // Reset cache so spatie registry sees created models
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // Create roles and assign permissions
        $superAdminRole = Role::findOrCreate('superadmin', 'web');
        $superAdminRole->syncPermissions($permissionModels);

        $supportRole = Role::findOrCreate('support', 'web');
        $supportRole->syncPermissions([
            AdminPermission::VIEW_ADMIN_PANEL->value,
            AdminPermission::VIEW_USERS->value,
            AdminPermission::VIEW_ACTIVITY_LOGS->value,
            AdminPermission::VIEW_SYSTEM_HEALTH->value,
        ]);
    }
}
