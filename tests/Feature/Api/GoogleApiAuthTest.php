<?php

namespace Tests\Feature\Api;

use App\Models\User;
use App\Modules\Admin\Models\SystemSetting;
use Firebase\JWT\JWT;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Routing\Middleware\ThrottleRequestsWithRedis;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class GoogleApiAuthTest extends TestCase
{
    use RefreshDatabase;

    private string $privateKeyPem = '';

    private array $jwkSet;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutMiddleware([
            ThrottleRequests::class,
            ThrottleRequestsWithRedis::class,
        ]);

        $resource = openssl_pkey_new([
            'private_key_bits' => 2048,
            'private_key_type' => OPENSSL_KEYTYPE_RSA,
        ]);
        openssl_pkey_export($resource, $this->privateKeyPem);
        $details = openssl_pkey_get_details($resource);

        $this->jwkSet = [
            'keys' => [
                [
                    'kty' => 'RSA',
                    'alg' => 'RS256',
                    'use' => 'sig',
                    'kid' => 'test-key-1',
                    'n' => rtrim(strtr(base64_encode($details['rsa']['n']), '+/', '-_'), '='),
                    'e' => rtrim(strtr(base64_encode($details['rsa']['e']), '+/', '-_'), '='),
                ],
            ],
        ];

        config([
            'services.google.allowed_client_ids' => ['test-web-client-id.apps.googleusercontent.com'],
        ]);

        Cache::forget('google_oauth_jwks_v3');
        Http::fake([
            'https://www.googleapis.com/oauth2/v3/certs' => Http::response($this->jwkSet, 200),
        ]);
    }

    private function signIdToken(array $claims = []): string
    {
        $now = time();
        $payload = array_merge([
            'iss' => 'https://accounts.google.com',
            'aud' => 'test-web-client-id.apps.googleusercontent.com',
            'sub' => 'mobile-google-sub-1',
            'email' => 'mobile.user@gmail.com',
            'email_verified' => true,
            'name' => 'Mobile Zora',
            'picture' => 'https://lh3.googleusercontent.com/a/mobile-avatar',
            'iat' => $now,
            'exp' => $now + 3600,
        ], $claims);

        return JWT::encode($payload, $this->privateKeyPem, 'RS256', 'test-key-1');
    }

    public function test_mobile_google_login_creates_new_user_and_returns_sanctum_token(): void
    {
        $idToken = $this->signIdToken();

        $response = $this->postJson('/api/v1/auth/google', [
            'id_token' => $idToken,
            'device_name' => 'Pixel 9 Pro',
            'currency' => 'USD',
            'timezone' => 'America/New_York',
        ]);

        $response->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.token_type', 'Bearer')
            ->assertJsonPath('data.user.email', 'mobile.user@gmail.com')
            ->assertJsonPath('data.user.has_password', false)
            ->assertJsonPath('data.user.auth_provider', 'google')
            ->assertJsonPath('data.user.currency', 'USD');

        $this->assertNotEmpty($response->json('data.token'));
    }

    public function test_mobile_google_login_rejects_wrong_audience_and_expired_token(): void
    {
        $wrongAudToken = $this->signIdToken(['aud' => 'wrong-client-id.apps.googleusercontent.com']);
        $this->postJson('/api/v1/auth/google', ['id_token' => $wrongAudToken])
            ->assertStatus(422)
            ->assertJsonValidationErrors('id_token');

        $expiredToken = $this->signIdToken(['exp' => time() - 3600]);
        $this->postJson('/api/v1/auth/google', ['id_token' => $expiredToken])
            ->assertStatus(422)
            ->assertJsonValidationErrors('id_token');
    }

    public function test_mobile_google_login_blocks_new_user_when_registration_closed_and_allows_existing(): void
    {
        SystemSetting::updateOrCreate(
            ['key' => 'allow_registration'],
            ['value' => '0', 'type' => 'boolean', 'group' => 'auth', 'label' => 'Allow Registration', 'default_value' => '1', 'is_public' => true]
        );
        Cache::forget('system_setting_allow_registration');

        $newToken = $this->signIdToken(['sub' => 'new-mobile-sub', 'email' => 'new.mobile@gmail.com']);
        $this->postJson('/api/v1/auth/google', ['id_token' => $newToken])
            ->assertStatus(403);

        User::factory()->create([
            'email' => 'existing.mobile@gmail.com',
            'google_id' => 'existing-mobile-sub',
            'auth_provider' => 'google',
            'password' => null,
        ]);

        $existingToken = $this->signIdToken(['sub' => 'existing-mobile-sub', 'email' => 'existing.mobile@gmail.com']);
        $this->postJson('/api/v1/auth/google', ['id_token' => $existingToken])
            ->assertOk()
            ->assertJsonPath('data.user.email', 'existing.mobile@gmail.com');

        Cache::forget('system_setting_allow_registration');
    }

    public function test_mobile_google_login_blocks_suspended_user(): void
    {
        User::factory()->create([
            'email' => 'suspended.mobile@gmail.com',
            'google_id' => 'suspended-mobile-sub',
            'is_suspended' => true,
        ]);

        $token = $this->signIdToken(['sub' => 'suspended-mobile-sub', 'email' => 'suspended.mobile@gmail.com']);
        $this->postJson('/api/v1/auth/google', ['id_token' => $token])
            ->assertStatus(401);
    }
}
