<?php

namespace App\Modules\User\Services;

use App\Models\User;
use App\Modules\User\Models\UserDevice;
use App\Notifications\PasswordResetOtpNotification;
use App\Notifications\VerifyEmailNotification;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Auth\Events\Verified;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\File\UploadedFile;

class AuthService
{
    /**
     * Register a new user and issue an API token.
     */
    public function register(array $data, ?string $deviceName = 'Android Device'): array
    {
        $requiresOtp = config('auth.otp_verification_required', true);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'currency' => $data['currency'] ?? 'BDT',
            'timezone' => $data['timezone'] ?? 'Asia/Dhaka',
            'locale' => $data['locale'] ?? 'en',
            'email_verified_at' => $requiresOtp ? null : now(),
        ]);

        $token = $user->createToken($deviceName ?? 'Android Device')->plainTextToken;

        $otp = $requiresOtp ? $this->sendEmailVerificationOtp($user) : null;

        return [
            'user' => $user,
            'token' => $token,
            'dev_otp' => ($requiresOtp && app()->environment('local', 'testing')) ? $otp : null,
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
     * Issue a fresh access token and revoke the current one (sliding session refresh).
     */
    public function refreshToken(User $user, ?string $deviceName = null): array
    {
        $currentToken = $user->currentAccessToken();
        $resolvedName = $deviceName ?? $currentToken?->name ?? 'Android Device';
        $currentToken?->delete();

        $token = $user->createToken($resolvedName)->plainTextToken;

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
    public function updatePassword(User $user, ?string $currentPassword, string $newPassword): void
    {
        if ($user->hasPassword() && (! $currentPassword || ! Hash::check($currentPassword, $user->password))) {
            throw ValidationException::withMessages([
                'current_password' => ['The provided password does not match your current password.'],
            ]);
        }

        $user->update([
            'password' => Hash::make($newPassword),
        ]);
    }

    /**
     * Upload and attach a profile photo, replacing any previous one.
     */
    public function updateAvatar(User $user, UploadedFile $file): User
    {
        if (! empty($user->avatar_path)
            && ! str_starts_with($user->avatar_path, 'http')
            && Storage::disk('public')->exists($user->avatar_path)) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $filename = bin2hex(random_bytes(20)).'.jpg';
        $path = "avatars/{$user->getKey()}/{$filename}";

        if (! $this->storeCompressedAvatar($file, $path)) {
            $path = $file->storeAs("avatars/{$user->getKey()}", $filename, 'public');
        }

        $user->avatar_path = $path;
        $user->save();

        return $user->fresh();
    }

    /**
     * Downscale the upload to a 512px JPEG and write it straight to the
     * public disk. Returns false when GD is unavailable or the file cannot
     * be decoded, letting the caller fall back to storing the original.
     */
    private function storeCompressedAvatar(UploadedFile $file, string $path): bool
    {
        if (! extension_loaded('gd')) {
            return false;
        }

        try {
            $raw = @file_get_contents($file->getRealPath());
            $src = $raw === false ? false : @imagecreatefromstring($raw);
            if ($src === false) {
                return false;
            }

            $width = imagesx($src);
            $height = imagesy($src);
            if ($width <= 0 || $height <= 0) {
                imagedestroy($src);

                return false;
            }

            $scale = min(1, 512 / max($width, $height));
            $dstW = max(1, (int) round($width * $scale));
            $dstH = max(1, (int) round($height * $scale));
            $dst = imagecreatetruecolor($dstW, $dstH);
            imagefill($dst, 0, 0, imagecolorallocate($dst, 255, 255, 255));
            imagecopyresampled($dst, $src, 0, 0, 0, 0, $dstW, $dstH, $width, $height);
            imagedestroy($src);

            ob_start();
            $encoded = imagejpeg($dst, null, 80);
            $bytes = ob_get_clean();
            imagedestroy($dst);

            if (! $encoded || $bytes === false || $bytes === '') {
                return false;
            }

            return Storage::disk('public')->put($path, $bytes);
        } catch (\Throwable) {
            return false;
        }
    }

    /**
     * Remove the profile photo, if one exists.
     */
    public function removeAvatar(User $user): User
    {
        if (! empty($user->avatar_path)
            && ! str_starts_with($user->avatar_path, 'http')
            && Storage::disk('public')->exists($user->avatar_path)) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $user->avatar_path = null;
        $user->save();

        return $user->fresh();
    }

    /**
     * Delete user account and revoke all tokens (Google Play compliance).
     */
    public function deleteAccount(User $user, ?string $password): void
    {
        if ($user->hasPassword()) {
            if (! $password || ! Hash::check($password, $user->password)) {
                throw ValidationException::withMessages([
                    'password' => ['The provided password does not match your current password.'],
                ]);
            }
        } elseif ($password !== 'DELETE') {
            throw ValidationException::withMessages([
                'confirmation' => ['Please type DELETE to confirm permanent account deletion.'],
            ]);
        }

        // Revoke all tokens
        $user->tokens()->delete();

        // Delete registered mobile devices
        UserDevice::where('user_id', $user->id)->delete();

        // Remove profile photo
        if (! empty($user->avatar_path)
            && ! str_starts_with($user->avatar_path, 'http')
            && Storage::disk('public')->exists($user->avatar_path)) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        // Soft delete user
        $user->delete();
    }

    /**
     * Generate and dispatch a 6-digit password reset OTP for mobile clients.
     */
    public function sendPasswordResetOtp(string $email): ?string
    {
        $user = User::where('email', $email)->first();

        if (! $user) {
            // Return silently to prevent email enumeration.
            return null;
        }

        $code = (string) random_int(100000, 999999);

        DB::table('password_reset_tokens')->updateOrInsert(
            ['email' => $email],
            [
                'token' => Hash::make($code),
                'created_at' => now(),
            ]
        );

        Cache::forget('pw_reset_attempts:'.strtolower($email));
        $user->notify(new PasswordResetOtpNotification($code));

        return $code;
    }

    /**
     * Verify mobile password reset OTP and update password.
     */
    public function resetPasswordWithOtp(string $email, string $code, string $newPassword, ?string $deviceName = 'Android Device'): array
    {
        $attemptKey = 'pw_reset_attempts:'.strtolower($email);
        $attempts = (int) Cache::get($attemptKey, 0);
        if ($attempts >= 5) {
            throw ValidationException::withMessages([
                'code' => ['Too many invalid attempts. Please request a new password reset code.'],
            ]);
        }

        $record = DB::table('password_reset_tokens')->where('email', $email)->first();

        if (! $record) {
            throw ValidationException::withMessages([
                'code' => ['Invalid or expired password reset code.'],
            ]);
        }

        // 60-minute expiry
        if (Carbon::parse($record->created_at)->addMinutes(60)->isPast()) {
            DB::table('password_reset_tokens')->where('email', $email)->delete();
            Cache::forget($attemptKey);
            throw ValidationException::withMessages([
                'code' => ['The password reset code has expired. Please request a new one.'],
            ]);
        }

        if (! Hash::check($code, $record->token)) {
            $newAttempts = $attempts + 1;
            Cache::put($attemptKey, $newAttempts, now()->addMinutes(60));
            if ($newAttempts >= 5) {
                DB::table('password_reset_tokens')->where('email', $email)->delete();
            }
            throw ValidationException::withMessages([
                'code' => ['The password reset code provided is invalid.'],
            ]);
        }

        $user = User::where('email', $email)->firstOrFail();
        $user->update([
            'password' => Hash::make($newPassword),
        ]);

        // Clear used code and attempt counter
        DB::table('password_reset_tokens')->where('email', $email)->delete();
        Cache::forget($attemptKey);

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
    public function sendEmailVerificationOtp(User $user): ?string
    {
        if (! config('auth.otp_verification_required', true)) {
            return null;
        }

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
        if ($user->hasVerifiedEmail() && ! is_null($user->email_verified_at)) {
            return $user;
        }

        if (! config('auth.otp_verification_required', true)) {
            if (! $user->email_verified_at) {
                $user->markEmailAsVerified();
            }

            return $user->fresh();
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
