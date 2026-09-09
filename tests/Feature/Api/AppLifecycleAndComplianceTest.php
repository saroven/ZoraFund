<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\User\Models\UserDevice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AppLifecycleAndComplianceTest extends TestCase
{
    use RefreshDatabase;

    public function test_app_config_endpoint_returns_versioning_and_features(): void
    {
        $response = $this->getJson('/api/v1/app/config');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'app_name' => config('app.name'),
                    'versioning' => [
                        'min_supported_version' => '1.0.0',
                        'force_update' => false,
                    ],
                    'features' => [
                        'offline_sync' => true,
                        'biometric_auth' => true,
                    ],
                ],
            ]);
    }

    public function test_user_can_request_otp_and_reset_password(): void
    {
        $user = User::factory()->create([
            'email' => 'resetme@example.com',
            'password' => Hash::make('OldPassword123!'),
        ]);

        // 1. Request OTP code
        $forgotResponse = $this->postJson('/api/v1/auth/forgot-password', [
            'email' => 'resetme@example.com',
        ]);

        $forgotResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'otp_sent' => true,
                ],
            ]);

        $otp = $forgotResponse->json('data.dev_otp');
        $this->assertNotEmpty($otp);

        // Verify token saved in password_reset_tokens
        $this->assertDatabaseHas('password_reset_tokens', [
            'email' => 'resetme@example.com',
        ]);

        // 2. Submit new password with OTP
        $resetResponse = $this->postJson('/api/v1/auth/reset-password', [
            'email' => 'resetme@example.com',
            'code' => $otp,
            'password' => 'NewStrongPassword123!',
            'password_confirmation' => 'NewStrongPassword123!',
            'device_name' => 'Pixel 9 Pro',
        ]);

        $resetResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'token_type' => 'Bearer',
                ],
            ]);

        // User should now be able to authenticate with new password
        $this->assertTrue(Hash::check('NewStrongPassword123!', $user->fresh()->password));

        // OTP record should be purged
        $this->assertDatabaseMissing('password_reset_tokens', [
            'email' => 'resetme@example.com',
        ]);
    }

    public function test_user_can_delete_account_for_google_play_compliance(): void
    {
        $user = User::factory()->create([
            'password' => Hash::make('CorrectPassword123!'),
        ]);

        // Attach token and device
        $token = $user->createToken('Android Device')->plainTextToken;
        UserDevice::create([
            'user_id' => $user->id,
            'device_id' => 'device-delete-test',
        ]);

        // Attempt deletion with wrong password -> 422
        $failResponse = $this->actingAs($user, 'sanctum')
            ->deleteJson('/api/v1/auth/me', [
                'password' => 'WrongPassword!',
            ]);

        $failResponse->assertStatus(422)
            ->assertJsonValidationErrors(['password']);

        // Attempt deletion with correct password -> 200
        $successResponse = $this->actingAs($user, 'sanctum')
            ->deleteJson('/api/v1/auth/me', [
                'password' => 'CorrectPassword123!',
            ]);

        $successResponse->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'Your account and personal data have been scheduled for permanent deletion.',
            ]);

        // User should be soft-deleted
        $this->assertSoftDeleted('users', ['id' => $user->id]);

        // Tokens and devices revoked
        $this->assertCount(0, $user->tokens);
        $this->assertDatabaseMissing('user_devices', ['user_id' => $user->id]);
    }

    public function test_assetlinks_json_is_accessible_for_android_app_links(): void
    {
        $response = $this->getJson('/.well-known/assetlinks.json');

        $response->assertStatus(200)
            ->assertJsonStructure([
                [
                    'relation',
                    'target' => [
                        'namespace',
                        'package_name',
                        'sha256_cert_fingerprints',
                    ],
                ],
            ]);
    }
}
