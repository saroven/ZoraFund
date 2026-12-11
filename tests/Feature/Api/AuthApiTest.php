<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_via_api(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Android User',
            'email' => 'android@example.com',
            'password' => 'Password123!',
            'currency' => 'BDT',
            'device_name' => 'Pixel 8 Pro',
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Registration successful.',
            ])
            ->assertJsonStructure([
                'success',
                'message',
                'data' => [
                    'user' => [
                        'id',
                        'name',
                        'email',
                        'currency',
                    ],
                    'token',
                    'token_type',
                ],
                'meta' => ['timestamp', 'version'],
            ]);

        $this->assertDatabaseHas('users', [
            'email' => 'android@example.com',
            'currency' => 'BDT',
        ]);
    }

    public function test_user_can_login_via_api(): void
    {
        $user = User::factory()->create([
            'email' => 'login@example.com',
            'password' => bcrypt('Secret123!'),
        ]);

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => 'login@example.com',
            'password' => 'Secret123!',
            'device_name' => 'Samsung S24',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Login successful.',
            ])
            ->assertJsonStructure([
                'data' => [
                    'user' => ['id', 'email'],
                    'token',
                ],
            ]);
    }

    public function test_authenticated_user_can_fetch_profile(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/auth/me');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'id' => $user->id,
                    'email' => $user->email,
                ],
            ]);
    }

    public function test_user_can_update_profile(): void
    {
        $user = User::factory()->create(['currency' => 'BDT']);

        $response = $this->actingAs($user, 'sanctum')
            ->putJson('/api/v1/auth/profile', [
                'currency' => 'USD',
                'name' => 'Updated Name',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'name' => 'Updated Name',
                    'currency' => 'USD',
                ],
            ]);

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'currency' => 'USD',
        ]);
    }

    public function test_user_can_register_fcm_device(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/v1/auth/devices', [
                'device_id' => 'device-uuid-12345',
                'device_name' => 'Pixel 8 Pro',
                'platform' => 'android',
                'fcm_token' => 'sample-fcm-token-xyz',
                'app_version' => '1.0.0',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'device_id' => 'device-uuid-12345',
                    'platform' => 'android',
                    'fcm_registered' => true,
                ],
            ]);

        $this->assertDatabaseHas('user_devices', [
            'user_id' => $user->id,
            'device_id' => 'device-uuid-12345',
            'fcm_token' => 'sample-fcm-token-xyz',
        ]);
    }

    public function test_user_can_logout(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('test')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer '.$token)
            ->postJson('/api/v1/auth/logout');

        $response->assertStatus(200)
            ->assertJson(['success' => true]);

        $this->assertCount(0, $user->tokens);
    }

    public function test_user_can_logout_all_devices(): void
    {
        $user = User::factory()->create();
        $tokenA = $user->createToken('phone')->plainTextToken;
        $tokenB = $user->createToken('tablet')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer '.$tokenA)
            ->postJson('/api/v1/auth/logout-all');

        $response->assertStatus(200)
            ->assertJson(['success' => true]);

        $this->assertCount(0, $user->fresh()->tokens);
    }

    public function test_user_can_refresh_token_and_revoke_old_token(): void
    {
        $user = User::factory()->create();
        $oldToken = $user->createToken('Android Mobile App')->plainTextToken;

        $response = $this->withHeader('Authorization', 'Bearer '.$oldToken)
            ->postJson('/api/v1/auth/refresh', [
                'device_name' => 'Android Mobile App',
            ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
            ])
            ->assertJsonStructure([
                'success',
                'data' => ['user', 'token'],
            ]);

        $newToken = $response->json('data.token');
        $this->assertNotEmpty($newToken);
        $this->assertNotSame($oldToken, $newToken);
        $this->assertCount(1, $user->fresh()->tokens);

        // Old token must no longer authenticate (forget memoized guards:
        // within one test app instance Sanctum would replay the cached user)
        $this->app['auth']->forgetGuards();
        $this->withHeader('Authorization', 'Bearer '.$oldToken)
            ->getJson('/api/v1/auth/me')
            ->assertStatus(401);
    }
}
