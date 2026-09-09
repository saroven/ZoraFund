<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminRolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PermissionRefreshCommandTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminRolesAndPermissionsSeeder::class);
    }

    public function test_permission_refresh_command_executes_successfully(): void
    {
        $admin = User::factory()->create();
        $admin->assignRole('superadmin');

        $this->artisan('permission:refresh')
            ->expectsOutputToContain('Flushing Spatie permission cache...')
            ->expectsOutputToContain('Roles and permissions refreshed successfully')
            ->assertExitCode(0);

        $this->assertTrue($admin->fresh()->hasRole('superadmin'));
        $this->assertTrue($admin->fresh()->hasPermissionTo('view-admin-panel'));
        $this->assertTrue($admin->fresh()->hasPermissionTo('view-activity-logs'));
    }
}
