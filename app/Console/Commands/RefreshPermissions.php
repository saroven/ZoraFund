<?php

namespace App\Console\Commands;

use App\Models\User;
use Database\Seeders\AdminRolesAndPermissionsSeeder;
use Illuminate\Console\Command;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RefreshPermissions extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'permission:refresh';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Flushes permission cache and re-seeds all roles and permissions for development';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('Flushing Spatie permission cache...');
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $this->info('Re-seeding admin roles and permissions...');
        $this->call('db:seed', [
            '--class' => AdminRolesAndPermissionsSeeder::class,
            '--force' => true,
        ]);

        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        $roles = Role::with('permissions')->get();
        $tableData = [];

        foreach ($roles as $role) {
            $userCount = User::role($role->name)->count();
            $permissionsList = $role->permissions->pluck('name')->implode(', ');
            $tableData[] = [
                $role->name,
                $role->guard_name,
                $permissionsList ?: 'none',
                $userCount,
            ];
        }

        $this->info('✔ Roles and permissions refreshed successfully.');
        $this->table(['Role Name', 'Guard', 'Synced Permissions', 'Assigned Users'], $tableData);

        return self::SUCCESS;
    }
}
