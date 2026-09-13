<?php

namespace App\Modules\User\Services;

use App\Models\User;
use App\Modules\User\Models\UserDevice;
use App\Notifications\VerifyEmailNotification;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthService
{
    /**
     * Register a new user and issue an API token.
     */
    public function register(array $data, ?string $deviceName = 'Android Device'): array
    {
        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'currency' => $data['currency'] ?? 'BDT',
            'timezone' => $data['timezone'] ?? 'Asia/Dhaka',
            'locale' => $data['locale'] ?? 'en',
        ]);

        $token = $user->createToken($deviceName ?? 'Android Device')->plainTextToken;

        $otp = $this->sendEmailVerificationOtp($user);

        return [
            'user' => $user,
            'token' => $token,
            'dev_otp' => app()->environment('local', 'testing') ? $otp : null,
        ];
    }

    /**
     * Authenticate a user and issue an API token.
     */
    public function login(string $email, string $password, ?string $deviceName = 'Android Device'): array
    {
        $user = User::where('email', $email)->first();

        if (! $user || ! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages([
                'email' => [__('auth.failed')],
            ]);
        }

        if ($user->is_suspended || $user->trashed()) {
            throw new AuthenticationException('Your account has been suspended. Please contact support.');
        }

        $token = $user->createToken($deviceName ?? 'Android Device')->plainTextToken;

        return [
            'user' => $user,
            'token' => $token,
        ];
    }

    /**
     * Revoke the current access token.
     */
    public function logout(User $user): void
    {
        $user->currentAccessToken()?->delete();
    }

    /**
     * Revoke all access tokens for the user across all devices.
     */
    public function logoutAll(User $user): void
    {
        $user->tokens()->delete();
    }

    /**
     * Update user profile settings.
     */
    public function updateProfile(User $user, array $data): User
    {
        $user->update(array_filter([
            'name' => $data['name'] ?? null,
            'currency' => $data['currency'] ?? null,
            'timezone' => $data['timezone'] ?? null,
            'locale' => $data['locale'] ?? null,
        ], fn ($val) => ! is_null($val)));

        return $user->fresh();
    }

    /**
     * Update user password.
     */
    public function updatePassword(User $user, string $currentPassword, string $newPassword): void
    {
        if (! Hash::check($currentPassword, $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['The provided password does not match your current password.'],
            ]);
        }

        $user->update([
            'password' => Hash::make($newPassword),
        ]);
    }

    /**
     * Delete user account and revoke all tokens (Google Play compliance).
     */
    public function deleteAccount(User $user, string $password): void
    {
        if (! Hash::check($password, $user->password)) {
            throw ValidationException::withMessages([
                'password' => ['The provided password does not match your current password.'],
            ]);
        }

        // Revoke all tokens
        $user->tokens()->delete();

        // Delete registered mobile devices
        UserDevice::where('user_id', $user->id)->delete();

        // Soft delete user
        $user->delete();
    }

    /**
     * Generate and dispatch a 6-digit password reset OTP for mobile clients.
     */
    public function sendPasswordResetOtp(string $email): string
    {
        $user = User::where('email', $email)->first();

        if (! $user) {
            throw ValidationException::withMessages([
                'email' => ['We could not find an account associated with this email address.'],
            ]);
        }

        $code = (string) random_int(100000, 999999);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $email],
            [
                'token' => Hash::make($code),
                'created_at' => now(),
            ]
        );

        return $code;
    }

    /**
     * Verify mobile password reset OTP and update password.
     */
    public function resetPasswordWithOtp(string $email, string $code, string $newPassword, ?string $deviceName = 'Android Device'): array
    {
        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (! $record) {
            throw ValidationException::withMessages([
                'code' => ['Invalid or expired password reset code.'],
            ]);
        }

        // 60-minute expiry
        if (Carbon::parse($record->created_at)->addMinutes(60)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();
            throw ValidationException::withMessages([
                'code' => ['The password reset code has expired. Please request a new one.'],
            ]);
        }

        if (! Hash::check($code, $record->token)) {
            throw ValidationException::withMessages([
                'code' => ['The password reset code provided is invalid.'],
            ]);
        }

        $user = User::where('email', $email)->firstOrFail();
        $user->update([
            'password' => Hash::make($newPassword),
        ]);

        // Clear used code
        DB::table('password_reset_tokens')->where('email', $email)->delete();

        // Revoke all existing sessions/tokens across all devices for security
        $user->tokens()->delete();

        // Issue fresh token for the current device
        $token = $user->createToken($deviceName ?? 'Android Device')->plainTextToken;

        return [
            'user' => $user,
            'token' => $token,
        ];
    }

    /**
     * Register or update a mobile device for push notifications.
     */
    public function registerDevice(User $user, array $data): UserDevice
    {
        return UserDevice::updateOrCreate(
            [
                'user_id' => $user->id,
                'device_id' => $data['device_id'],
            ],
            [
                'device_name' => $data['device_name'] ?? null,
                'platform' => $data['platform'] ?? 'android',
                'fcm_token' => $data['fcm_token'] ?? null,
                'app_version' => $data['app_version'] ?? null,
                'last_active_at' => now(),
            ]
        );
    }

    /**
     * Generate and dispatch a 6-digit email verification OTP for mobile clients.
     */
    public function sendEmailVerificationOtp(User $user): string
    {
        $code = (string) random_int(100000, 999999);

        DB::table('email_verification_tokens')->updateOrInsert(
            ['email' => $user->getEmailForVerification()],
            [
                'token' => Hash::make($code),
                'created_at' => now(),
            ]
        );


        $user->notify(new VerifyEmailNotification($code));

        return $code;
    }

    /**
     * Verify mobile email verification OTP and mark user as verified.
     */
    public function verifyEmailWithOtp(User $user, string $code): User
    {
        if ($user->hasVerifiedEmail()) {
            return $user;
        }

        $email = $user->getEmailForVerification();
        $record = DB::table('email_verification_tokens')->where('email', $email)->first();

        if (! $record) {
            throw ValidationException::withMessages([
                'code' => ['Invalid or expired email verification code.'],
            ]);
        }

        // 60-minute expiry
        if ($record->created_at && Carbon::parse($record->created_at)->addMinutes(60)->isPast()) {
            DB::table('email_verification_tokens')->where('email', $email)->delete();
            throw ValidationException::withMessages([
                'code' => ['The verification code has expired. Please request a new one.'],
            ]);
        }

        if (! Hash::check($code, $record->token)) {
            throw ValidationException::withMessages([
                'code' => ['The verification code provided is invalid.'],
            ]);
        }

        if ($user->markEmailAsVerified()) {
            event(new Verified($user));
        }

        DB::table('email_verification_tokens')->where('email', $email)->delete();


        return $user->fresh();
    }
}

