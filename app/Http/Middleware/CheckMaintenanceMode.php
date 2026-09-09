<?php

namespace App\Http\Middleware;

use App\Modules\Admin\Services\SystemSettingService;
use Closure;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    public function __construct(
        private SystemSettingService $settingService
    ) {}

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $systemStatus = $this->settingService->get('system_status', 'operational');

        if ($systemStatus === 'maintenance') {
            // Bypass maintenance mode for admin panel, login/logout, and superadmin/support users
            if (
                $request->is('admin*') ||
                $request->is('login') ||
                $request->is('logout') ||
                ($request->user() && $request->user()->can('view-admin-panel'))
            ) {
                return $next($request);
            }

            $maintenanceMessage = $this->settingService->get('maintenance_message', 'System is undergoing scheduled maintenance.');

            if ($request->wantsJson()) {
                return response()->json([
                    'message' => $maintenanceMessage,
                ], 503);
            }

            return Inertia::render('Maintenance', [
                'message' => $maintenanceMessage,
                'status' => $systemStatus,
            ])->toResponse($request)->setStatusCode(503);
        }

        return $next($request);
    }
}
