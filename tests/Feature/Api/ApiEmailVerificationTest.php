<?php

namespace Tests\Feature\Api;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ApiEmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_unverified_user_cannot_access_protected_api_routes(): void
    {
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/v1/accounts');

        $response->assertStatus(403)
            ->assertJson([
                'success' => false,
                'error_code' => 'EMAIL_NOT_VERIFIED',
            ]);
    }

    public function test_verified_user_can_access_protected_api_routes(): void
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/v1/accounts');

        $response->assertStatus(200)
            ->assertJson(['success' => true]);
    }

    public function test_resend_verification_email_returns_otp_in_testing_env(): void
    {
        Mail::fake();
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/v1/auth/email/resend');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => ['dev_otp'],
            ]);

        $otp = $response->json('data.dev_otp');
        $this->assertNotNull($otp);
        $this->assertEquals(6, strlen($otp));
    }

    public function test_unverified_user_can_verify_email_with_valid_otp(): void
    {
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $otp = '123456';
        DB::table('email_verification_tokens')->insert([
            'email' => $user->email,
            'token' => Hash::make($otp),
            'created_at' => now(),
        ]);

        $response = $this->postJson('/api/v1/auth/email/verify', [
            'code' => $otp,
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'is_email_verified' => true,
                ],
            ]);

        $this->assertTrue($user->fresh()->hasVerifiedEmail());

        // Verified user can now access protected routes
        $accountResponse = $this->getJson('/api/v1/accounts');
        $accountResponse->assertStatus(200);
    }

    public function test_verify_email_with_invalid_otp_fails(): void
    {
        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        DB::table('email_verification_tokens')->insert([
            'email' => $user->email,
            'token' => Hash::make('123456'),
            'created_at' => now(),
        ]);

        $response = $this->postJson('/api/v1/auth/email/verify', [
            'code' => '999999',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['code']);

        $this->assertFalse($user->fresh()->hasVerifiedEmail());
    }

    public function test_when_otp_verification_disabled_unverified_user_can_access_protected_api_routes(): void
    {
        config(['auth.otp_verification_required' => false]);

        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $response = $this->getJson('/api/v1/accounts');

        $response->assertStatus(200)
            ->assertJson(['success' => true]);
    }

    public function test_when_otp_verification_disabled_registration_auto_verifies_user(): void
    {
        config(['auth.otp_verification_required' => false]);

        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'Auto Verified User',
            'email' => 'autoverified@example.com',
            'password' => 'Password123!',
            'currency' => 'USD',
        ]);

        $response->assertStatus(201)
            ->assertJson([
                'success' => true,
                'data' => [
                    'user' => [
                        'email' => 'autoverified@example.com',
                        'is_email_verified' => true,
                    ],
                ],
            ]);

        $user = User::where('email', 'autoverified@example.com')->firstOrFail();
        $this->assertNotNull($user->email_verified_at);
        $this->assertTrue($user->hasVerifiedEmail());
    }

    public function test_when_otp_verification_disabled_resend_email_returns_not_required(): void
    {
        config(['auth.otp_verification_required' => false]);

        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/v1/auth/email/resend');

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'message' => 'OTP verification is not required.',
            ]);
    }

    public function test_when_otp_verification_disabled_verify_endpoint_returns_success(): void
    {
        config(['auth.otp_verification_required' => false]);

        $user = User::factory()->unverified()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/v1/auth/email/verify', [
            'code' => '123456',
        ]);

        $response->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'is_email_verified' => true,
                ],
            ]);

        $this->assertTrue($user->fresh()->hasVerifiedEmail());
    }
}
