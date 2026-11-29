<?php

namespace App\Modules\User\Services;

use App\Models\User;
use App\Modules\Admin\Services\SystemSettingService;
use App\Modules\Billing\Services\SubscriptionService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\Events\Registered;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;
use Firebase\JWT\JWK;
use Firebase\JWT\JWT;

class GoogleAuthService
{
    private const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';

    private const GOOGLE_JWKS_CACHE_KEY = 'google_oauth_jwks_v3';

    public function __construct(
        private SystemSettingService $settingService,
        private SubscriptionService $subscriptionService
    ) {}

    /**
     * Verify a Google Sign-In ID token (RS256) against Google's JWKS and allowed client IDs.
     *
     * @return array{
     *     google_id: string,
     *     email: string,
     *     email_verified: bool,
     *     name: ?string,
     *     avatar: ?string
     * }
     *
     * @throws ValidationException
     */
    public function verifyIdToken(string $idToken): array
    {
        $allowedAudiences = array_values(array_filter(
            (array) config('services.google.allowed_client_ids', [])
        ));

        if ($allowedAudiences === []) {
            throw ValidationException::withMessages([
                'id_token' => ['Google authentication is not configured on the server.'],
            ]);
        }

        $payload = $this->decodeIdTokenWithJwks($idToken);

        $issuer = (string) ($payload->iss ?? '');
        if (! in_array($issuer, ['https://accounts.google.com', 'accounts.google.com'], true)) {
            throw ValidationException::withMessages([
                'id_token' => ['Invalid Google token issuer.'],
            ]);
        }

        $audience = (string) ($payload->aud ?? '');
        if ($audience === '' || ! in_array($audience, $allowedAudiences, true)) {
            throw ValidationException::withMessages([
                'id_token' => ['Google token audience does not match this application.'],
            ]);
        }

        $googleId = trim((string) ($payload->sub ?? ''));
        $email = strtolower(trim((string) ($payload->email ?? '')));
        if ($googleId === '' || $email === '') {
            throw ValidationException::withMessages([
                'id_token' => ['Google token is missing required user claims.'],
            ]);
        }

        return [
            'google_id' => $googleId,
            'email' => $email,
            'email_verified' => (bool) ($payload->email_verified ?? false),
            'name' => isset($payload->name) ? (string) $payload->name : null,
            'avatar' => isset($payload->picture) ? (string) $payload->picture : null,
        ];
    }

    /**
     * Decode and verify an RS256 Google ID token, refreshing the JWKS cache once on key mismatch.
     *
     * @throws ValidationException
     */
    private function decodeIdTokenWithJwks(string $idToken): \stdClass
    {
        $previousLeeway = JWT::$leeway;
        JWT::$leeway = 60;

        try {
            $jwks = $this->fetchGoogleJwks(forceRefresh: false);

            try {
                return JWT::decode($idToken, JWK::parseKeySet($jwks));
            } catch (\Throwable $firstError) {
                // Google rotates keys periodically; refresh JWKS once in case `kid` was rotated.
                $freshJwks = $this->fetchGoogleJwks(forceRefresh: true);

                try {
                    return JWT::decode($idToken, JWK::parseKeySet($freshJwks));
                } catch (\Throwable) {
                    throw ValidationException::withMessages([
                        'id_token' => ['Invalid or expired Google ID token.'],
                    ]);
                }
            }
        } finally {
            JWT::$leeway = $previousLeeway;
        }
    }

    /**
     * @return array<string, mixed>
     *
     * @throws ValidationException
     */
    private function fetchGoogleJwks(bool $forceRefresh): array
    {
        if ($forceRefresh) {
            Cache::forget(self::GOOGLE_JWKS_CACHE_KEY);
        }

        return Cache::remember(self::GOOGLE_JWKS_CACHE_KEY, 3600, function (): array {
            $response = Http::timeout(5)->get(self::GOOGLE_JWKS_URL);
            if (! $response->successful()) {
                throw ValidationException::withMessages([
                    'id_token' => ['Unable to fetch Google signing keys. Please try again.'],
                ]);
            }

            $json = $response->json();
            if (! is_array($json) || empty($json['keys'])) {
                throw ValidationException::withMessages([
                    'id_token' => ['Google signing key response was malformed.'],
                ]);
            }

            return $json;
        });
    }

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
