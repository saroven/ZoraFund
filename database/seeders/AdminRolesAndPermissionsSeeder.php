<?php

namespace Database\Seeders;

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

        // Create permissions
        $permissions = [
            'view-admin-panel',
            'view-users',
            'suspend-users',
            'delete-users',
            'manage-subscriptions',
            'view-activity-logs',
            'view-system-health',
            'manage-settings',
        ];

        $permissionModels = [];
        foreach ($permissions as $permissionName) {
            $permissionModels[] = Permission::findOrCreate($permissionName, 'web');
        }

        // Reset cache so spatie registry sees created models
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // Create roles and assign permissions
        $superAdminRole = Role::findOrCreate('superadmin', 'web');
        $superAdminRole->syncPermissions($permissionModels);

        $supportRole = Role::findOrCreate('support', 'web');
        $supportRole->syncPermissions([
            'view-admin-panel',
            'view-users',
            'view-activity-logs',
            'view-system-health',
        ]);
    }
}
