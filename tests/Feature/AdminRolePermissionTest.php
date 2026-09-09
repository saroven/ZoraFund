<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminRolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AdminRolePermissionTest extends TestCase
{
    use RefreshDatabase;

    protected User $superadmin;

    protected User $supportUser;

    protected User $targetUser;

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

        $this->targetUser = User::factory()->create();
    }

    public function test_support_role_can_view_admin_dashboard_and_users(): void
    {
        $this->actingAs($this->supportUser)
            ->get(route('admin.dashboard'))
            ->assertStatus(200);

        $this->actingAs($this->supportUser)
            ->get(route('admin.users.index'))
            ->assertStatus(200);

        $this->actingAs($this->supportUser)
            ->get(route('admin.users.show', $this->targetUser))
            ->assertStatus(200);
    }

    public function test_support_role_is_forbidden_from_suspending_users(): void
    {
        $response = $this->actingAs($this->supportUser)
            ->patch(route('admin.users.suspend', $this->targetUser));

        $response->assertStatus(403);
    }

    public function test_support_role_is_forbidden_from_deleting_users(): void
    {
        $response = $this->actingAs($this->supportUser)
            ->delete(route('admin.users.destroy', $this->targetUser));

        $response->assertStatus(403);

        $this->targetUser->delete(); // soft delete manually

        $responseForce = $this->actingAs($this->supportUser)
            ->delete(route('admin.users.force-destroy', $this->targetUser), [
                'password' => 'secret-support-password',
                'email' => $this->targetUser->email,
            ]);

        $responseForce->assertStatus(403);
    }

    public function test_superadmin_can_perform_all_admin_actions(): void
    {
        $this->actingAs($this->superadmin)
            ->patch(route('admin.users.suspend', $this->targetUser))
            ->assertRedirect();

        $this->assertTrue($this->targetUser->fresh()->is_suspended);

        $this->actingAs($this->superadmin)
            ->delete(route('admin.users.destroy', $this->targetUser))
            ->assertRedirect();

        $this->assertSoftDeleted('users', ['id' => $this->targetUser->id]);

        $this->actingAs($this->superadmin)
            ->delete(route('admin.users.force-destroy', $this->targetUser), [
                'password' => 'secret-admin-password',
                'email' => $this->targetUser->email,
            ])
            ->assertRedirect();

        $this->assertDatabaseMissing('users', ['id' => $this->targetUser->id]);
    }

    public function test_force_delete_rejects_mismatched_confirmation_email(): void
    {
        $this->targetUser->delete(); // soft delete manually

        $this->actingAs($this->superadmin)
            ->delete(route('admin.users.force-destroy', $this->targetUser), [
                'password' => 'secret-admin-password',
                'email' => 'wrong@example.com',
            ])
            ->assertSessionHasErrors('email');

        $this->assertDatabaseHas('users', ['id' => $this->targetUser->id]);
    }
}
