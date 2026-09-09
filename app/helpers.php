<?php

use App\Modules\Admin\Services\SystemSettingService;

if (! function_exists('setting')) {
    /**
     * Helper to retrieve a cached system setting.
     */
    function setting(string $key, mixed $default = null): mixed
    {
        try {
            return app(SystemSettingService::class)->get($key, $default);
        } catch (\Throwable $e) {
            return $default;
        }
    }
}
