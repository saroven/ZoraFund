<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\AdminRolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class UserForceDeleteTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(AdminRolesAndPermissionsSeeder::class);

        $this->admin = User::factory()->create([
            'password' => Hash::make('secret-admin-password'),
        ]);
        $this->admin->assignRole('superadmin');
    }

    public function test_force_delete_on_active_non_trashed_user_returns_422(): void
    {
        $targetUser = User::factory()->create();

        $response = $this->actingAs($this->admin)->delete(route('admin.users.force-destroy', $targetUser), [
            'password' => 'secret-admin-password',
        ]);

        $response->assertStatus(422);
        $this->assertDatabaseHas('users', ['id' => $targetUser->id]);
    }

    public function test_force_delete_with_invalid_password_returns_validation_error(): void
    {
        $targetUser = User::factory()->create();
        $targetUser->delete(); // Soft-deleted first

        $response = $this->actingAs($this->admin)->delete(route('admin.users.force-destroy', $targetUser), [
            'password' => 'wrong-password',
            'email' => $targetUser->email,
        ]);

        $response->assertStatus(302);
        $response->assertSessionHasErrors(['password']);
        $this->assertSoftDeleted('users', ['id' => $targetUser->id]);
    }

    public function test_force_delete_on_trashed_user_with_valid_password_permanently_purges_record(): void
    {
        $targetUser = User::factory()->create();
        $targetUserId = $targetUser->id;
        $targetUser->delete(); // Soft-deleted first

        $response = $this->actingAs($this->admin)->delete(route('admin.users.force-destroy', $targetUserId), [
            'password' => 'secret-admin-password',
            'email' => $targetUser->email,
        ]);

        $response->assertRedirect('/admin/users');

        $this->assertDatabaseMissing('users', ['id' => $targetUserId]);
        $this->assertDatabaseHas('admin_activity_logs', [
            'admin_user_id' => $this->admin->id,
            'action' => 'user.force_delete',
            'target_id' => $targetUserId,
        ]);
    }

    public function test_admin_cannot_soft_delete_themselves(): void
    {
        $response = $this->actingAs($this->admin)->delete(route('admin.users.destroy', $this->admin));

        $response->assertStatus(403);
        $this->assertDatabaseHas('users', ['id' => $this->admin->id, 'deleted_at' => null]);
    }

    public function test_admin_cannot_force_delete_themselves(): void
    {
        $response = $this->actingAs($this->admin)->delete(route('admin.users.force-destroy', $this->admin), [
            'password' => 'secret-admin-password',
        ]);

        $response->assertStatus(403);
        $this->assertDatabaseHas('users', ['id' => $this->admin->id]);
    }

    public function test_cannot_suspend_soft_deleted_user(): void
    {
        $targetUser = User::factory()->create();
        $targetUser->delete();

        $response = $this->actingAs($this->admin)->patch(route('admin.users.suspend', $targetUser));

        $response->assertStatus(422);
    }
}
