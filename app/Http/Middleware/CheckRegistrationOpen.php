<?php

namespace App\Http\Middleware;

use App\Modules\Admin\Services\SystemSettingService;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckRegistrationOpen
{
    public function __construct(
        private SystemSettingService $settingService
    ) {}

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $allowRegistration = $this->settingService->get('allow_registration', true);

        if (! $allowRegistration) {
            if ($request->wantsJson()) {
                return response()->json([
                    'message' => 'New user registrations are currently disabled by system administrator.',
                ], 403);
            }

            return back()->with('error', 'New user registrations are currently disabled.');
        }

        return $next($request);
    }
}
