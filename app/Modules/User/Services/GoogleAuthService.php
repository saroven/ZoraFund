<?php

namespace App\Modules\User\Services;

use App\Models\User;
use App\Modules\Admin\Services\SystemSettingService;
use App\Modules\Billing\Services\SubscriptionService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

class GoogleAuthService
{
    public function __construct(
        private SystemSettingService $settingService,
        private SubscriptionService $subscriptionService
    ) {}

    /**
     * Find an existing user by Google ID or verified email, or register a new user.
     *
     * @param  array{
     *     google_id: string,
     *     email: string,
     *     email_verified?: bool,
     *     name?: ?string,
     *     avatar?: ?string
     * }  $googlePayload
     * @param  array{currency?: ?string, timezone?: ?string, locale?: ?string}  $preferences
     *
     * @throws AuthenticationException
     * @throws AuthorizationException
     * @throws ValidationException
     */
    public function findOrCreateUser(array $googlePayload, array $preferences = []): User
    {
        $googleId = trim((string) ($googlePayload['google_id'] ?? ''));
        $email = strtolower(trim((string) ($googlePayload['email'] ?? '')));
        $emailVerified = (bool) ($googlePayload['email_verified'] ?? false);

        if ($googleId === '' || $email === '') {
            throw ValidationException::withMessages([
                'email' => ['Google account did not return a valid identifier or email address.'],
            ]);
        }

        if (! $emailVerified) {
            throw ValidationException::withMessages([
                'email' => ['Your Google account email address is not verified.'],
            ]);
        }

        return DB::transaction(function () use ($googleId, $email, $googlePayload, $preferences): User {
            $user = User::withTrashed()->where('google_id', $googleId)->first();

            if (! $user) {
                $user = User::withTrashed()->where('email', $email)->first();
            }

            if ($user) {
                if ((bool) ($user->is_suspended ?? false) || $user->trashed()) {
                    throw new AuthenticationException('Your account has been suspended. Please contact support.');
                }

                $wasUnverified = is_null($user->email_verified_at);

                $updates = [];
                if (empty($user->google_id)) {
                    $updates['google_id'] = $googleId;
                }
                if ($wasUnverified) {
                    // Prevent pre-hijacking: if an attacker created an unverified account
                    // with this email, clear the unverified password and revoke tokens.
                    $updates['email_verified_at'] = now();
                    if (! empty($user->password)) {
                        $updates['password'] = null;
                        $updates['auth_provider'] = 'google';
                    }
                }
                if (empty($user->avatar_path) && ! empty($googlePayload['avatar'])) {
                    $updates['avatar_path'] = $googlePayload['avatar'];
                }

                if ($updates !== []) {
                    $user->forceFill($updates)->save();
                }

                if ($wasUnverified) {
                    $user->tokens()->delete();
                    if (Schema::hasTable('email_verification_tokens')) {
                        DB::table('email_verification_tokens')->where('email', $user->email)->delete();
                    }
                }

                return $user->fresh();
            }

            $allowRegistration = (bool) $this->settingService->get('allow_registration', true);
            if (! $allowRegistration) {
                throw new AuthorizationException('New user registrations are currently disabled by system administrator.');
            }

            $displayName = trim((string) ($googlePayload['name'] ?? ''));
            if ($displayName === '') {
                $displayName = strstr($email, '@', true) ?: 'ZoraFund User';
            }

            $user = User::create([
                'name' => $displayName,
                'email' => $email,
                'google_id' => $googleId,
                'auth_provider' => 'google',
                'password' => null,
                'email_verified_at' => now(),
                'avatar_path' => $googlePayload['avatar'] ?? null,
                'currency' => $preferences['currency'] ?? 'BDT',
                'timezone' => $preferences['timezone'] ?? 'Asia/Dhaka',
                'locale' => $preferences['locale'] ?? 'en',
            ]);

            $this->subscriptionService->assignDefaultPlan($user);

            event(new Registered($user));

            return $user;
        });
    }
}
