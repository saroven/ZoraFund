<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Modules\User\Services\GoogleAuthService;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Auth\AuthenticationException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\InvalidStateException;

class SocialAuthController extends Controller
{
    /**
     * Redirect the user to Google's OAuth 2.0 consent screen.
     */
    public function redirect(): RedirectResponse
    {
        return Socialite::driver('google')->redirect();
    }

    /**
     * Handle the OAuth 2.0 callback from Google.
     */
    public function callback(Request $request, GoogleAuthService $googleAuth): RedirectResponse
    {
        if ($request->filled('error')) {
            return redirect()->route('login')
                ->with('error', 'Google sign-in was cancelled or denied.');
        }

        try {
            $socialiteUser = Socialite::driver('google')->user();
        } catch (InvalidStateException $e) {
            Log::warning('Google OAuth invalid state', ['message' => $e->getMessage()]);

            return redirect()->route('login')
                ->with('error', 'Your Google sign-in session expired. Please try again.');
        } catch (\Throwable $e) {
            Log::warning('Google OAuth callback failed', ['message' => $e->getMessage()]);

            return redirect()->route('login')
                ->with('error', 'Unable to sign in with Google right now. Please try again.');
        }

        $rawUser = property_exists($socialiteUser, 'user') && is_array($socialiteUser->user)
            ? $socialiteUser->user
            : [];

        try {
            $user = $googleAuth->findOrCreateUser([
                'google_id' => (string) $socialiteUser->getId(),
                'email' => (string) $socialiteUser->getEmail(),
                'email_verified' => (bool) ($rawUser['email_verified'] ?? $rawUser['verified_email'] ?? true),
                'name' => $socialiteUser->getName() ?: $socialiteUser->getNickname(),
                'avatar' => $socialiteUser->getAvatar(),
            ]);
        } catch (AuthenticationException|AuthorizationException $e) {
            return redirect()->route('login')->with('error', $e->getMessage());
        } catch (ValidationException $e) {
            $firstError = collect($e->errors())->flatten()->first() ?? 'Google sign-in failed.';

            return redirect()->route('login')->with('error', $firstError);
        }

        Auth::login($user, remember: true);
        $request->session()->regenerate();

        return redirect()->intended(route('dashboard', absolute: false));
    }
}
