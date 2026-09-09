<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminRolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminGrantCommandTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminRolesAndPermissionsSeeder::class);
    }

    public function test_grant_command_rejects_nonexistent_role(): void
    {
        $user = User::factory()->create();

        $this->artisan('admin:grant', [
            'email' => $user->email,
            'role' => 'invalid-role-name',
        ])
            ->expectsOutputToContain("Role 'invalid-role-name' not found in database")
            ->assertExitCode(1);
    }

    public function test_grant_command_successfully_assigns_superadmin_role(): void
    {
        $user = User::factory()->create();

        $this->artisan('admin:grant', [
            'email' => $user->email,
            'role' => 'superadmin',
        ])
            ->assertExitCode(0);

        $this->assertTrue($user->fresh()->hasRole('superadmin'));
    }

    public function test_grant_command_prompts_confirmation_when_user_already_has_roles(): void
    {
        $user = User::factory()->create();
        $user->assignRole('support');

        $this->artisan('admin:grant', [
            'email' => $user->email,
            'role' => 'superadmin',
        ])
            ->expectsConfirmation("User {$user->email} already has role(s): [support]. Overwrite with 'superadmin'?", 'no')
            ->expectsOutputToContain('Operation cancelled.')
            ->assertExitCode(0);

        $this->assertTrue($user->fresh()->hasRole('support'));
        $this->assertFalse($user->fresh()->hasRole('superadmin'));
    }

    public function test_grant_command_overwrites_with_force_flag(): void
    {
        $user = User::factory()->create();
        $user->assignRole('support');

        $this->artisan('admin:grant', [
            'email' => $user->email,
            'role' => 'superadmin',
            '--force' => true,
        ])
            ->assertExitCode(0);

        $this->assertTrue($user->fresh()->hasRole('superadmin'));
        $this->assertFalse($user->fresh()->hasRole('support'));
    }
}
