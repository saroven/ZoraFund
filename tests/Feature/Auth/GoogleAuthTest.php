<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use App\Modules\Admin\Models\SystemSetting;
use App\Modules\User\Services\AuthService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Laravel\Socialite\Contracts\Provider;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Tests\TestCase;

class GoogleAuthTest extends TestCase
{
    use RefreshDatabase;

    private function mockSocialiteGoogleUser(array $overrides = []): void
    {
        $googleUser = new SocialiteUser;
        $googleUser->map([
            'id' => $overrides['id'] ?? 'google-sub-123456',
            'name' => $overrides['name'] ?? 'Alice Zora',
            'email' => $overrides['email'] ?? 'alice@gmail.com',
            'avatar' => $overrides['avatar'] ?? 'https://lh3.googleusercontent.com/a/default-user',
        ]);
        $googleUser->user = array_merge([
            'sub' => $overrides['id'] ?? 'google-sub-123456',
            'email' => $overrides['email'] ?? 'alice@gmail.com',
            'email_verified' => $overrides['email_verified'] ?? true,
        ], $overrides['raw'] ?? []);

        $provider = Mockery::mock(Provider::class);
        $provider->shouldReceive('user')->once()->andReturn($googleUser);

        Socialite::shouldReceive('driver')->with('google')->once()->andReturn($provider);
    }

    public function test_google_redirect_redirects_to_google(): void
    {
        config([
            'services.google.client_id' => 'test-client-id',
            'services.google.client_secret' => 'test-client-secret',
            'services.google.redirect' => 'http://localhost/auth/google/callback',
        ]);

        $response = $this->get(route('auth.google.redirect'));

        $response->assertRedirect();
        $this->assertStringContainsString('accounts.google.com', (string) $response->headers->get('Location'));
    }

    public function test_google_callback_creates_new_passwordless_user_and_logs_in(): void
    {
        $this->mockSocialiteGoogleUser();

        $response = $this->get(route('auth.google.callback'));

        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertAuthenticated();

        $user = User::where('email', 'alice@gmail.com')->first();
        $this->assertNotNull($user);
        $this->assertSame('google-sub-123456', $user->google_id);
        $this->assertSame('google', $user->auth_provider);
        $this->assertNull($user->password);
        $this->assertFalse($user->hasPassword());
        $this->assertNotNull($user->email_verified_at);
        $this->assertSame('https://lh3.googleusercontent.com/a/default-user', $user->avatar_url);
    }

    public function test_google_callback_links_existing_verified_user_without_overwriting_name_or_avatar(): void
    {
        $existing = User::factory()->create([
            'name' => 'Original Name',
            'email' => 'alice@gmail.com',
            'avatar_path' => 'avatars/existing/custom.jpg',
            'email_verified_at' => now(),
        ]);

        $this->mockSocialiteGoogleUser([
            'name' => 'Google Name',
            'avatar' => 'https://lh3.googleusercontent.com/a/new-avatar',
        ]);

        $response = $this->get(route('auth.google.callback'));

        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertAuthenticatedAs($existing);

        $existing->refresh();
        $this->assertSame('google-sub-123456', $existing->google_id);
        $this->assertSame('Original Name', $existing->name);
        $this->assertSame('avatars/existing/custom.jpg', $existing->avatar_path);
    }

    public function test_google_callback_clears_unverified_password_on_link_to_prevent_pre_hijacking(): void
    {
        $unverified = User::factory()->create([
            'email' => 'victim@gmail.com',
            'password' => Hash::make('attacker-password'),
            'email_verified_at' => null,
        ]);
        $unverified->createToken('attacker-device');

        $this->mockSocialiteGoogleUser([
            'id' => 'google-victim-999',
            'email' => 'victim@gmail.com',
        ]);

        $response = $this->get(route('auth.google.callback'));

        $response->assertRedirect(route('dashboard', absolute: false));
        $this->assertAuthenticatedAs($unverified);

        $unverified->refresh();
        $this->assertNull($unverified->password);
        $this->assertFalse($unverified->hasPassword());
        $this->assertNotNull($unverified->email_verified_at);
        $this->assertSame('google-victim-999', $unverified->google_id);
        $this->assertCount(0, $unverified->tokens);
    }

    public function test_google_callback_blocks_new_registration_when_registration_closed_but_allows_existing(): void
    {
        SystemSetting::updateOrCreate(
            ['key' => 'allow_registration'],
            ['value' => '0', 'type' => 'boolean', 'group' => 'auth', 'label' => 'Allow Registration', 'default_value' => '1', 'is_public' => true]
        );
        Cache::forget('system_setting_allow_registration');

        $this->mockSocialiteGoogleUser(['id' => 'new-user-id', 'email' => 'new@gmail.com']);

        $response = $this->get(route('auth.google.callback'));
        $response->assertRedirect(route('login'));
        $response->assertSessionHas('error');
        $this->assertGuest();
        $this->assertDatabaseMissing('users', ['email' => 'new@gmail.com']);

        // Existing Google user can still sign in
        $existing = User::factory()->create([
            'email' => 'existing@gmail.com',
            'google_id' => 'existing-google-id',
            'auth_provider' => 'google',
            'password' => null,
        ]);

        $this->mockSocialiteGoogleUser(['id' => 'existing-google-id', 'email' => 'existing@gmail.com']);

        $loginResponse = $this->get(route('auth.google.callback'));
        $loginResponse->assertRedirect(route('dashboard', absolute: false));
        $this->assertAuthenticatedAs($existing);

        Cache::forget('system_setting_allow_registration');
    }

    public function test_google_callback_blocks_suspended_and_soft_deleted_users(): void
    {
        User::factory()->create([
            'email' => 'suspended@gmail.com',
            'google_id' => 'suspended-id',
            'is_suspended' => true,
        ]);

        $this->mockSocialiteGoogleUser(['id' => 'suspended-id', 'email' => 'suspended@gmail.com']);

        $response = $this->get(route('auth.google.callback'));
        $response->assertRedirect(route('login'));
        $response->assertSessionHas('error');
        $this->assertGuest();

        $deleted = User::factory()->create([
            'email' => 'deleted@gmail.com',
            'google_id' => 'deleted-id',
        ]);
        $deleted->delete();

        $this->mockSocialiteGoogleUser(['id' => 'deleted-id', 'email' => 'deleted@gmail.com']);

        $deletedResponse = $this->get(route('auth.google.callback'));
        $deletedResponse->assertRedirect(route('login'));
        $deletedResponse->assertSessionHas('error');
        $this->assertGuest();
    }

    public function test_google_callback_handles_cancellation_and_invalid_state_gracefully(): void
    {
        $cancelResponse = $this->get(route('auth.google.callback', ['error' => 'access_denied']));
        $cancelResponse->assertRedirect(route('login'));
        $cancelResponse->assertSessionHas('error');

        $provider = Mockery::mock(Provider::class);
        $provider->shouldReceive('user')->once()->andThrow(new InvalidStateException);
        Socialite::shouldReceive('driver')->with('google')->once()->andReturn($provider);

        $stateResponse = $this->get(route('auth.google.callback'));
        $stateResponse->assertRedirect(route('login'));
        $stateResponse->assertSessionHas('error');
    }

    public function test_passwordless_user_can_set_password_remove_external_avatar_and_delete_account(): void
    {
        $user = User::factory()->create([
            'password' => null,
            'auth_provider' => 'google',
            'google_id' => 'google-pwless-1',
            'avatar_path' => 'https://lh3.googleusercontent.com/a/avatar',
            'email_verified_at' => now(),
        ]);

        // Removing external avatar does not crash Storage::disk('public')
        $updated = app(AuthService::class)->removeAvatar($user);
        $this->assertNull($updated->avatar_path);

        // Set initial password without current_password
        $pwResponse = $this->actingAs($user)->put(route('password.update'), [
            'password' => 'NewSecurePass123!',
            'password_confirmation' => 'NewSecurePass123!',
        ]);
        $pwResponse->assertSessionHasNoErrors();
        $this->assertTrue($user->fresh()->hasPassword());

        // Passwordless user deletion using confirmation=DELETE
        $pwlessUser = User::factory()->create([
            'password' => null,
            'auth_provider' => 'google',
            'google_id' => 'google-pwless-2',
        ]);

        $badDelete = $this->actingAs($pwlessUser)->delete(route('profile.destroy'), [
            'confirmation' => 'WRONG',
        ]);
        $badDelete->assertSessionHasErrors('confirmation');

        $goodDelete = $this->actingAs($pwlessUser)->delete(route('profile.destroy'), [
            'confirmation' => 'DELETE',
        ]);
        $goodDelete->assertRedirect('/');
        $this->assertSoftDeleted('users', ['id' => $pwlessUser->id]);
    }
}
