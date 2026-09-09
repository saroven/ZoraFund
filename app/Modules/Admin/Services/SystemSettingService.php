<?php

namespace App\Modules\Admin\Services;

use App\Modules\Admin\Models\SystemSetting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;

class SystemSettingService
{
    private const CACHE_PREFIX = 'system_setting_';

    private const PUBLIC_CACHE_KEY = 'system_settings_public';

    public function __construct(
        private AdminActivityLogger $activityLogger
    ) {}

    /**
     * Get all system settings grouped by domain category.
     */
    public function getGroupedSettings(): array
    {
        $settings = SystemSetting::all();

        $grouped = [];
        foreach ($settings as $setting) {
            $options = null;
            if (! empty($setting->options)) {
                $options = is_string($setting->options) ? json_decode($setting->options, true) : $setting->options;
            }

            $grouped[$setting->group][] = [
                'id' => $setting->id,
                'key' => $setting->key,
                'value' => $setting->casted_value,
                'raw_value' => $setting->value,
                'default_value' => SystemSetting::castValue($setting->default_value, $setting->type),
                'type' => $setting->type,
                'group' => $setting->group,
                'label' => $setting->label,
                'description' => $setting->description,
                'options' => $options,
                'rules' => $setting->rules,
                'is_public' => $setting->is_public,
            ];
        }

        return $grouped;
    }

    /**
     * Retrieve a specific setting value (cached).
     */
    public function get(string $key, mixed $default = null): mixed
    {
        try {
            return Cache::rememberForever(self::CACHE_PREFIX.$key, function () use ($key, $default) {
                if (! Schema::hasTable('system_settings')) {
                    return $default;
                }

                $setting = SystemSetting::where('key', $key)->first();
                if (! $setting) {
                    return $default;
                }

                return $setting->casted_value;
            });
        } catch (\Throwable $e) {
            return $default;
        }
    }

    /**
     * Get all public settings as key-value pairs (cached for Inertia share).
     */
    public function getPublicSettings(): array
    {
        return Cache::rememberForever(self::PUBLIC_CACHE_KEY, function () {
            return SystemSetting::where('is_public', true)
                ->get()
                ->mapWithKeys(fn ($setting) => [$setting->key => $setting->casted_value])
                ->toArray();
        });
    }

    /**
     * Update a batch of settings with validation and audit diff logging.
     *
     * @throws ValidationException
     */
    public function updateSettings(array $input, Request $request): array
    {
        $allSettings = SystemSetting::all()->keyBy('key');

        // Dynamically build validation rules
        $rules = [];
        foreach ($allSettings as $key => $setting) {
            if (array_key_exists($key, $input) && ! empty($setting->rules)) {
                $rules[$key] = $setting->rules;
            }
        }

        $validator = Validator::make($input, $rules);
        if ($validator->fails()) {
            throw new ValidationException($validator);
        }

        $changed = [];

        foreach ($input as $key => $newValue) {
            if (! $allSettings->has($key)) {
                continue;
            }

            $setting = $allSettings->get($key);
            $formattedNewValue = SystemSetting::formatForStorage($newValue, $setting->type);
            $oldValue = $setting->value;

            if ($oldValue !== $formattedNewValue) {
                $setting->update(['value' => $formattedNewValue]);

                $changed[$key] = [
                    'old' => SystemSetting::castValue($oldValue, $setting->type),
                    'new' => SystemSetting::castValue($formattedNewValue, $setting->type),
                ];

                Cache::forget(self::CACHE_PREFIX.$key);
            }
        }

        if (! empty($changed)) {
            Cache::forget(self::PUBLIC_CACHE_KEY);

            $this->activityLogger->log(
                $request,
                'admin.settings_updated',
                SystemSetting::class,
                null,
                [
                    'updated_keys' => array_keys($changed),
                    'diff' => $changed,
                ]
            );
        }

        return $changed;
    }

    /**
     * Reset a single setting back to factory default value.
     */
    public function resetSetting(string $key, Request $request): bool
    {
        $setting = SystemSetting::where('key', $key)->first();
        if (! $setting) {
            return false;
        }

        $oldValue = $setting->value;
        $defaultValue = $setting->default_value;

        if ($oldValue !== $defaultValue) {
            $setting->update(['value' => $defaultValue]);

            Cache::forget(self::CACHE_PREFIX.$key);
            Cache::forget(self::PUBLIC_CACHE_KEY);

            $this->activityLogger->log(
                $request,
                'admin.setting_reset',
                SystemSetting::class,
                $key,
                [
                    'key' => $key,
                    'old_value' => SystemSetting::castValue($oldValue, $setting->type),
                    'default_value' => SystemSetting::castValue($defaultValue, $setting->type),
                ]
            );
        }

        return true;
    }
}
