<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Modules\User\Services\AuthService;
use Illuminate\Auth\Events\Verified;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Tests\TestCase;

class EmailVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_email_verification_screen_can_be_rendered(): void
    {
        $user = User::factory()->unverified()->create();

        $response = $this->actingAs($user)->get('/verify-email');

        $response->assertStatus(200);
    }

    public function test_email_can_be_verified(): void
    {
        $user = User::factory()->unverified()->create();

        Event::fake();

        $verificationUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => sha1($user->email)]
        );

        $response = $this->actingAs($user)->get($verificationUrl);

        Event::assertDispatched(Verified::class);
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
        $response->assertRedirect(route('dashboard', absolute: false).'?verified=1');
    }

    public function test_email_is_not_verified_with_invalid_hash(): void
    {
        $user = User::factory()->unverified()->create();

        $verificationUrl = URL::temporarySignedRoute(
            'verification.verify',
            now()->addMinutes(60),
            ['id' => $user->id, 'hash' => sha1('wrong-email')]
        );

        $this->actingAs($user)->get($verificationUrl);

        $this->assertFalse($user->fresh()->hasVerifiedEmail());
    }

    public function test_email_can_be_verified_via_web_otp_code(): void
    {
        Mail::fake();
        $user = User::factory()->unverified()->create();

        $authService = app(AuthService::class);
        $otp = $authService->sendEmailVerificationOtp($user);

        $verifiedUser = $authService->verifyEmailWithOtp($user, $otp);

        $this->assertTrue($verifiedUser->hasVerifiedEmail());
        $this->assertTrue($user->fresh()->hasVerifiedEmail());
    }

    public function test_when_otp_verification_disabled_web_registration_auto_verifies_and_redirects_to_dashboard(): void
    {
        config(['auth.otp_verification_required' => false]);

        $response = $this->post('/register', [
            'name' => 'Web Auto Verified',
            'email' => 'webauto@example.com',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);

        $user = User::where('email', 'webauto@example.com')->firstOrFail();
        $this->assertNotNull($user->email_verified_at);
        $this->assertTrue($user->hasVerifiedEmail());
        $response->assertRedirect(route('dashboard', absolute: false));
    }

    public function test_when_otp_verification_disabled_prompt_redirects_to_dashboard(): void
    {
        config(['auth.otp_verification_required' => false]);

        $user = User::factory()->unverified()->create();

        $response = $this->actingAs($user)->get('/verify-email');

        $response->assertRedirect(route('dashboard', absolute: false));
    }
}
