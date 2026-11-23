<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureApiEmailIsVerified
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next, ?string $redirectToRoute = null): Response
    {
        if (! config('auth.otp_verification_required', true)) {
            return $next($request);
        }

        $user = $request->user();

        if (! $user || ($user instanceof MustVerifyEmail && ! $user->hasVerifiedEmail())) {
            if ($request->expectsJson() || $request->is('api/*')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Your email address is not verified.',
                    'data' => null,
                    'meta' => [
                        'timestamp' => now()->toIso8601String(),
                        'version' => 'v1',
                    ],
                    'errors' => [
                        'email' => ['Your email address is not verified.'],
                    ],
                    'error_code' => 'EMAIL_NOT_VERIFIED',
                ], 403);
            }

            return redirect()->guest($redirectToRoute ?: route('verification.notice'));
        }

        return $next($request);
    }
}
