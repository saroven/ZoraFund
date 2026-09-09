<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Admin\Models\AdminActivityLog;
use App\Modules\Admin\Models\SystemSetting;
use App\Modules\Admin\Services\SystemSettingService;
use Database\Seeders\AdminRolesAndPermissionsSeeder;
use Database\Seeders\SystemSettingSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminSettingsTest extends TestCase
{
    use RefreshDatabase;

    protected User $superadmin;

    protected User $supportUser;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminRolesAndPermissionsSeeder::class);
        $this->seed(SystemSettingSeeder::class);

        $this->superadmin = User::factory()->create([
            'password' => Hash::make('secret-admin-password'),
        ]);
        $this->superadmin->assignRole('superadmin');

        $this->supportUser = User::factory()->create([
            'password' => Hash::make('secret-support-password'),
        ]);
        $this->supportUser->assignRole('support');
    }

    public function test_guest_is_redirected_from_settings(): void
    {
        $response = $this->get(route('admin.settings.index'));
        $response->assertRedirect('/login');
    }

    public function test_regular_user_receives_403_on_settings(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get(route('admin.settings.index'));
        $response->assertStatus(403);
    }

    public function test_support_user_without_manage_settings_permission_receives_403(): void
    {
        $response = $this->actingAs($this->supportUser)->get(route('admin.settings.index'));
        $response->assertStatus(403);
    }

    public function test_superadmin_can_access_system_settings(): void
    {
        $response = $this->actingAs($this->superadmin)->get(route('admin.settings.index'));
        $response->assertStatus(200);
    }

    public function test_superadmin_can_update_settings_and_audit_log_is_written(): void
    {
        $response = $this->actingAs($this->superadmin)->post(route('admin.settings.update'), [
            'site_name' => 'Updated Personal Wealth',
            'announcement_enabled' => true,
            'announcement_text' => 'Quarterly tax filing reminder!',
        ]);

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertEquals('Updated Personal Wealth', app(SystemSettingService::class)->get('site_name'));
        $this->assertTrue(app(SystemSettingService::class)->get('announcement_enabled'));

        // Verify audit log entry was created
        $this->assertDatabaseHas('admin_activity_logs', [
            'admin_user_id' => $this->superadmin->id,
            'action' => 'admin.settings_updated',
        ]);
    }

    public function test_superadmin_can_reset_setting_to_default(): void
    {
        // First modify setting
        SystemSetting::where('key', 'site_name')->update(['value' => 'Modified Title']);

        $response = $this->actingAs($this->superadmin)->post(route('admin.settings.reset', 'site_name'));

        $response->assertRedirect();
        $response->assertSessionHas('success');

        $this->assertEquals('Personal Wealth Manager', app(SystemSettingService::class)->get('site_name'));

        $this->assertDatabaseHas('admin_activity_logs', [
            'admin_user_id' => $this->superadmin->id,
            'action' => 'admin.setting_reset',
        ]);
    }

    public function test_system_settings_service_casts_values_properly(): void
    {
        $service = app(SystemSettingService::class);

        $this->assertIsBool($service->get('allow_registration'));
        $this->assertIsInt($service->get('session_lifetime_minutes'));
        $this->assertIsString($service->get('site_name'));
    }

    public function test_superadmin_can_fetch_setting_history(): void
    {
        // Update setting to generate audit log
        $this->actingAs($this->superadmin)->post(route('admin.settings.update'), [
            'site_name' => 'History Test Title',
        ]);

        $response = $this->actingAs($this->superadmin)->get(route('admin.settings.history', 'site_name'));

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'key',
            'history',
        ]);
    }

    public function test_maintenance_mode_middleware_blocks_regular_users_and_allows_superadmin(): void
    {
        // Enable maintenance mode
        SystemSetting::where('key', 'system_status')->update(['value' => 'maintenance']);
        app(SystemSettingService::class)->get('system_status'); // clear/refresh cache

        $user = User::factory()->create();

        // Regular user accessing dashboard gets 503 Maintenance response
        $response = $this->actingAs($user)->get(route('dashboard'));
        $response->assertStatus(503);

        // Superadmin accessing admin panel bypasses maintenance mode
        $adminResponse = $this->actingAs($this->superadmin)->get(route('admin.dashboard'));
        $adminResponse->assertStatus(200);
    }
}
