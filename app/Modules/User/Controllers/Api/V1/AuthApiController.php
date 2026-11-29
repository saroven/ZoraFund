<?php

namespace App\Modules\User\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\User\Resources\V1\UserResource;
use App\Modules\User\Services\AuthService;
use App\Modules\User\Services\GoogleAuthService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;

class AuthApiController extends BaseApiController
{
    public function __construct(
        private AuthService $authService
    ) {}

    /**
     * Register a new user account.
     */
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users'],
            'password' => ['required', 'string', Password::defaults()],
            'currency' => ['nullable', 'string', 'size:3'],
            'timezone' => ['nullable', 'string', 'timezone'],
            'locale' => ['nullable', 'string', 'max:10'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        $result = $this->authService->register($validated, $request->input('device_name'));

        return $this->respondCreated([
            'user' => new UserResource($result['user']),
            'token' => $result['token'],
            'token_type' => 'Bearer',
        ], 'Registration successful.');
    }

    /**
     * Authenticate and retrieve an API access token.
     */
    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        $result = $this->authService->login(
            $validated['email'],
            $validated['password'],
            $request->input('device_name')
        );

        return $this->respondSuccess([
            'user' => new UserResource($result['user']),
            'token' => $result['token'],
            'token_type' => 'Bearer',
        ], 'Login successful.');
    }

    /**
     * Authenticate or register a mobile user via a verified Google Sign-In ID token.
     */
    public function googleLogin(Request $request, GoogleAuthService $googleAuth): JsonResponse
    {
        $validated = $request->validate([
            'id_token' => ['required', 'string'],
            'device_name' => ['nullable', 'string', 'max:100'],
            'currency' => ['nullable', 'string', 'size:3'],
            'timezone' => ['nullable', 'string', 'timezone'],
            'locale' => ['nullable', 'string', 'max:10'],
        ]);

        $googlePayload = $googleAuth->verifyIdToken($validated['id_token']);

        $user = $googleAuth->findOrCreateUser($googlePayload, [
            'currency' => $validated['currency'] ?? null,
            'timezone' => $validated['timezone'] ?? null,
            'locale' => $validated['locale'] ?? null,
        ]);

        $token = $user->createToken($validated['device_name'] ?? 'Android Device')->plainTextToken;

        return $this->respondSuccess([
            'user' => new UserResource($user),
            'token' => $token,
            'token_type' => 'Bearer',
        ], 'Login successful.');
    }

    /**
     * Get the authenticated user's profile and subscription info.
     */
    public function me(Request $request): JsonResponse
    {
        return $this->respondSuccess(new UserResource($request->user()));
    }

    /**
     * Update user profile settings.
     */
    public function updateProfile(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'currency' => ['sometimes', 'required', 'string', 'size:3'],
            'timezone' => ['sometimes', 'required', 'string', 'timezone'],
            'locale' => ['sometimes', 'required', 'string', 'max:10'],
        ]);

        $updatedUser = $this->authService->updateProfile($request->user(), $validated);

        return $this->respondSuccess(
            new UserResource($updatedUser),
            'Profile updated successfully.'
        );
    }

    /**
     * Upload or replace the authenticated user's profile photo.
     */
    public function uploadAvatar(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'avatar' => ['required', 'image', 'mimes:jpeg,png,webp', 'max:5120'],
        ]);

        $user = $this->authService->updateAvatar($request->user(), $validated['avatar']);

        return $this->respondSuccess(new UserResource($user), 'Profile photo updated.');
    }

    /**
     * Remove the authenticated user's profile photo.
     */
    public function removeAvatar(Request $request): JsonResponse
    {
        $user = $this->authService->removeAvatar($request->user());

        return $this->respondSuccess(new UserResource($user), 'Profile photo removed.');
    }

    /**
     * Update user password.
     */
    public function updatePassword(Request $request): JsonResponse
    {
        $rules = [
            'password' => ['required', 'string', Password::defaults(), 'confirmed'],
        ];
        if ($request->user()->hasPassword()) {
            $rules['current_password'] = ['required', 'string'];
        }

        $validated = $request->validate($rules);

        $this->authService->updatePassword(
            $request->user(),
            $validated['current_password'] ?? null,
            $validated['password']
        );

        return $this->respondSuccess(null, 'Password updated successfully.');
    }

    /**
     * Refresh the current device access token (sliding 30-day session).
     */
    public function refresh(Request $request): JsonResponse
    {
        $result = $this->authService->refreshToken(
            $request->user(),
            $request->input('device_name')
        );

        return $this->respondSuccess([
            'user' => new UserResource($result['user']),
            'token' => $result['token'],
        ], 'Token refreshed successfully.');
    }

    /**
     * Invalidate the current device access token.
     */
    public function logout(Request $request): JsonResponse
    {
        $this->authService->logout($request->user());

        return $this->respondSuccess(null, 'Logged out successfully.');
    }

    /**
     * Invalidate all access tokens across all devices.
     */
    public function logoutAll(Request $request): JsonResponse
    {
        $this->authService->logoutAll($request->user());

        return $this->respondSuccess(null, 'Logged out from all devices successfully.');
    }

    /**
     * Register or update mobile device FCM push token.
     */
    public function registerDevice(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'device_id' => ['required', 'string', 'max:255'],
            'device_name' => ['nullable', 'string', 'max:255'],
            'platform' => ['nullable', 'string', 'in:android,ios'],
            'fcm_token' => ['nullable', 'string'],
            'app_version' => ['nullable', 'string', 'max:50'],
        ]);

        $device = $this->authService->registerDevice($request->user(), $validated);

        return $this->respondSuccess([
            'device_id' => $device->device_id,
            'platform' => $device->platform,
            'fcm_registered' => ! empty($device->fcm_token),
        ], 'Device registered successfully.');
    }

    /**
     * Delete user account and personal data (Google Play Compliance).
     */
    public function deleteAccount(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasPassword()) {
            $validated = $request->validate([
                'password' => ['required', 'string'],
            ]);
            $credential = $validated['password'];
        } else {
            $validated = $request->validate([
                'confirmation' => ['required', 'string', 'in:DELETE'],
            ]);
            $credential = $validated['confirmation'];
        }

        $this->authService->deleteAccount($user, $credential);

        return $this->respondSuccess(null, 'Your account and personal data have been scheduled for permanent deletion.');
    }

    /**
     * Send a 6-digit password reset OTP to user email.
     */
    public function forgotPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
        ]);

        $otp = $this->authService->sendPasswordResetOtp($validated['email']);

        return $this->respondSuccess([
            'otp_sent' => true,
            'dev_otp' => app()->environment('local', 'testing') ? $otp : null,
        ], 'A 6-digit password reset code has been sent to your email.');
    }

    /**
     * Verify password reset OTP and set new password.
     */
    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'code' => ['required', 'string', 'size:6'],
            'password' => ['required', 'string', Password::defaults(), 'confirmed'],
            'device_name' => ['nullable', 'string', 'max:100'],
        ]);

        $result = $this->authService->resetPasswordWithOtp(
            $validated['email'],
            $validated['code'],
            $validated['password'],
            $request->input('device_name')
        );

        return $this->respondSuccess([
            'user' => new UserResource($result['user']),
            'token' => $result['token'],
            'token_type' => 'Bearer',
        ], 'Your password has been reset successfully.');
    }

    /**
     * Resend verification email and OTP to user.
     */
    public function resendVerificationEmail(Request $request): JsonResponse
    {
        if (! config('auth.otp_verification_required', true)) {
            return $this->respondSuccess(null, 'OTP verification is not required.');
        }

        if ($request->user()->hasVerifiedEmail()) {
            return $this->respondSuccess(null, 'Email is already verified.');
        }

        $otp = $this->authService->sendEmailVerificationOtp($request->user());

        return $this->respondSuccess([
            'otp_sent' => true,
            'dev_otp' => app()->environment('local', 'testing') ? $otp : null,
        ], 'Verification code has been sent to your email.');
    }

    /**
     * Verify user email using 6-digit OTP code.
     */
    public function verifyEmail(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'size:6'],
        ]);

        $user = $this->authService->verifyEmailWithOtp($request->user(), $validated['code']);

        return $this->respondSuccess(
            new UserResource($user),
            'Email address verified successfully.'
        );
    }
}
