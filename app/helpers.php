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
        } catch (Throwable $e) {
            return $default;
        }
    }
}

if (! function_exists('escape_csv_cell')) {
    /**
     * Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) in CSV cells.
     */
    function escape_csv_cell(mixed $value): string
    {
        if ($value === null) {
            return '';
        }

        $str = (string) $value;
        if ($str !== '' && preg_match('/^[=+\-@\t\r]/', $str)) {
            return "'".$str;
        }

        return $str;
    }
}

if (! function_exists('escape_csv_row')) {
    /**
     * @param  array<int, mixed>  $row
     * @return array<int, string>
     */
    function escape_csv_row(array $row): array
    {
        return array_map(fn (mixed $cell): string => escape_csv_cell($cell), $row);
    }
}
