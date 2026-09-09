<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Admin\Services\SystemHealthService;
use Database\Seeders\AdminRolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminHealthTest extends TestCase
{
    use RefreshDatabase;

    protected User $superadmin;

    protected User $supportUser;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminRolesAndPermissionsSeeder::class);

        $this->superadmin = User::factory()->create([
            'password' => Hash::make('secret-admin-password'),
        ]);
        $this->superadmin->assignRole('superadmin');

        $this->supportUser = User::factory()->create([
            'password' => Hash::make('secret-support-password'),
        ]);
        $this->supportUser->assignRole('support');
    }

    public function test_guest_is_redirected_from_system_health(): void
    {
        $response = $this->get(route('admin.health.index'));
        $response->assertRedirect('/login');
    }

    public function test_regular_user_receives_403_on_system_health(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get(route('admin.health.index'));
        $response->assertStatus(403);
    }

    public function test_superadmin_and_support_users_can_access_system_health(): void
    {
        $this->actingAs($this->superadmin)
            ->get(route('admin.health.index'))
            ->assertStatus(200);

        $this->actingAs($this->supportUser)
            ->get(route('admin.health.index'))
            ->assertStatus(200);
    }

    public function test_system_health_service_returns_valid_telemetry_structure(): void
    {
        $service = new SystemHealthService();
        $telemetry = $service->getSystemHealthData();

        $this->assertArrayHasKey('database', $telemetry);
        $this->assertArrayHasKey('runtime', $telemetry);
        $this->assertArrayHasKey('queue', $telemetry);
        $this->assertArrayHasKey('storage', $telemetry);

        $this->assertIsString($telemetry['database']['driver']);
        $this->assertIsString($telemetry['database']['dbSize']);
        $this->assertIsInt($telemetry['database']['tableCount']);
        $this->assertEquals('connected', $telemetry['database']['status']);

        $this->assertIsString($telemetry['runtime']['phpVersion']);
        $this->assertIsString($telemetry['runtime']['laravelVersion']);
    }
}
