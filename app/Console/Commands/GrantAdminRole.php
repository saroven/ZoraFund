<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Spatie\Permission\Models\Role;

class GrantAdminRole extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'admin:grant {email} {role=superadmin} {--force : Force overwrite existing user roles without prompt} {--permission=* : Optional individual permissions to grant}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Grant an admin role (support or superadmin) to a user by email';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $email = $this->argument('email');
        $roleName = strtolower($this->argument('role'));

        // 1. Check if role exists in database dynamically
        $role = Role::where('name', $roleName)->first();
        if (! $role) {
            $availableRoles = Role::pluck('name')->implode(', ');
            $this->error("Role '{$roleName}' not found in database. Available roles: ".($availableRoles ?: 'none'));

            return self::FAILURE;
        }

        // 2. Find target user
        $user = User::where('email', $email)->first();
        if (! $user) {
            $this->error("User with email '{$email}' not found.");

            return self::FAILURE;
        }

        // 3. Confirm before syncRoles if user already has assigned roles
        $existingRoles = $user->getRoleNames();
        if ($existingRoles->isNotEmpty() && ! $this->option('force')) {
            $rolesList = $existingRoles->implode(', ');
            if (! $this->confirm("User {$user->email} already has role(s): [{$rolesList}]. Overwrite with '{$roleName}'?")) {
                $this->info('Operation cancelled.');

                return self::SUCCESS;
            }
        }

        // 4. Sync role
        $previousRoles = $existingRoles->implode(', ') ?: 'none';
        $user->syncRoles([$roleName]);

        // 5. Handle optional individual permissions
        $permissions = $this->option('permission');
        if (! empty($permissions)) {
            $user->givePermissionTo($permissions);
        }

        $this->info("✔ Role updated for user {$user->name} ({$user->email})");
        $this->table(
            ['Field', 'Value'],
            [
                ['User ID', $user->id],
                ['Email', $user->email],
                ['Previous Role(s)', $previousRoles],
                ['New Role', $roleName],
                ['Additional Permissions', ! empty($permissions) ? implode(', ', $permissions) : 'none'],
            ]
        );

        return self::SUCCESS;
    }
}
