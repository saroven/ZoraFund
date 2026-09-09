<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Admin\Models\AdminActivityLog;
use Database\Seeders\AdminRolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminActivityLogTest extends TestCase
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

    public function test_guest_is_redirected_from_activity_logs(): void
    {
        $response = $this->get(route('admin.logs.index'));
        $response->assertRedirect('/login');
    }

    public function test_regular_user_receives_403_on_activity_logs(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)->get(route('admin.logs.index'));
        $response->assertStatus(403);
    }

    public function test_superadmin_and_support_users_can_access_activity_logs(): void
    {
        $this->actingAs($this->superadmin)
            ->get(route('admin.logs.index'))
            ->assertStatus(200);

        $this->actingAs($this->supportUser)
            ->get(route('admin.logs.index'))
            ->assertStatus(200);
    }

    public function test_activity_logs_can_be_filtered_by_action_and_search(): void
    {
        $log1 = new AdminActivityLog;
        $log1->admin_user_id = $this->superadmin->id;
        $log1->action = 'user.suspend';
        $log1->ip_address = '192.168.1.50';
        $log1->save();

        $log2 = new AdminActivityLog;
        $log2->admin_user_id = $this->superadmin->id;
        $log2->action = 'user.soft_delete';
        $log2->ip_address = '10.0.0.1';
        $log2->save();

        $responseAction = $this->actingAs($this->superadmin)
            ->get(route('admin.logs.index', ['action' => 'user.suspend']));

        $responseAction->assertStatus(200);

        $responseSearch = $this->actingAs($this->superadmin)
            ->get(route('admin.logs.index', ['search' => '192.168.1.50']));

        $responseSearch->assertStatus(200);
    }

    public function test_logs_props_are_frontend_safe_shapes(): void
    {
        $log = new AdminActivityLog;
        $log->admin_user_id = $this->superadmin->id;
        $log->action = 'user.suspend';
        $log->save();

        // Prime the cache, then assert the second (cached) response too.
        foreach (['first', 'cached'] as $pass) {
            $this->actingAs($this->superadmin)
                ->get(route('admin.logs.index'))
                ->assertStatus(200)
                ->assertInertia(fn ($page) => $page
                    ->where('distinctActions', ['user.suspend'])
                    ->where('stats.totalLogs', 1));
        }
    }
}
