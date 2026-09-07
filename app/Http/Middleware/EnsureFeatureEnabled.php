<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureFeatureEnabled
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next, string $feature): Response
    {
        $user = $request->user();

        if (! $user || ! $user->hasFeature($feature)) {
            if ($request->expectsJson()) {
                return response()->json([
                    'message' => 'Feature locked. Please upgrade to Pro to access this module.',
                    'feature' => $feature,
                    'upgrade_required' => true,
                ], 403);
            }

            if ($feature === 'investments') {
                return \Inertia\Inertia::render('Investments/UpgradePrompt')->toResponse($request);
            }

            return redirect()->route('dashboard')->with('error', "Upgrade to Pro to access {$feature}.");
        }

        return $next($request);
    }
}
