<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Api\BaseApiController;
use App\Modules\Admin\Services\SystemSettingService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AppConfigController extends BaseApiController
{
    public function __construct(
        private SystemSettingService $settingService
    ) {}

    /**
     * Mobile app startup configuration, version verification, and feature flags.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $systemStatus = $this->settingService->get('system_status', 'operational');
        $isMaintenance = $systemStatus === 'maintenance';
        $maintenanceMessage = $this->settingService->get('maintenance_message', 'System is undergoing scheduled maintenance.');

        $minVersion = (string) $this->settingService->get('app_min_version', '1.0.0');
        $latestVersion = (string) $this->settingService->get('app_latest_version', '1.0.0');

        $clientVersion = $request->header('X-App-Version') ?? $request->query('app_version', '1.0.0');
        $forceUpdate = version_compare($clientVersion, $minVersion, '<');

        return $this->respondSuccess([
            'app_name' => config('app.name', 'ZoraFund'),
            'versioning' => [
                'client_version' => $clientVersion,
                'min_supported_version' => $minVersion,
                'latest_version' => $latestVersion,
                'force_update' => $forceUpdate,
                'store_url' => 'https://play.google.com/store/apps/details?id=com.zorafund.app',
            ],
            'system' => [
                'status' => $systemStatus,
                'maintenance_mode' => $isMaintenance,
                'maintenance_message' => $isMaintenance ? $maintenanceMessage : null,
                'server_time' => now()->toIso8601String(),
            ],
            'localization' => [
                'default_currency' => 'BDT',
                'supported_currencies' => ['BDT', 'USD', 'EUR', 'GBP', 'INR', 'SAR', 'AED', 'CAD', 'AUD', 'SGD', 'MYR'],
                'default_timezone' => 'Asia/Dhaka',
            ],
            'features' => [
                'biometric_auth' => true,
                'offline_sync' => true,
                'financial_health_scoring' => true,
                'debt_payoff_simulator' => true,
                'lending_and_contacts' => true,
                'fcm_push_notifications' => true,
            ],
        ]);
    }
}
