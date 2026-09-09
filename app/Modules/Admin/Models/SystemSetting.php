<?php

namespace App\Modules\Admin\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SystemSetting extends Model
{
    use HasFactory;

    protected $table = 'system_settings';

    protected $fillable = [
        'key',
        'value',
        'default_value',
        'type',
        'group',
        'label',
        'description',
        'options',
        'rules',
        'is_public',
    ];

    protected $casts = [
        'is_public' => 'boolean',
    ];

    /**
     * Get the typed value attribute.
     */
    public function getCastedValueAttribute(): mixed
    {
        return static::castValue($this->value, $this->type);
    }

    /**
     * Cast raw string value to target type.
     */
    public static function castValue(?string $value, string $type): mixed
    {
        if ($value === null) {
            return null;
        }

        return match ($type) {
            'boolean' => filter_var($value, FILTER_VALIDATE_BOOLEAN),
            'integer' => (int) $value,
            'json' => json_decode($value, true),
            default => $value,
        };
    }

    /**
     * Format a value for database storage.
     */
    public static function formatForStorage(mixed $value, string $type): ?string
    {
        if ($value === null) {
            return null;
        }

        if ($type === 'boolean') {
            return $value ? 'true' : 'false';
        }

        if ($type === 'json' || is_array($value)) {
            return json_encode($value);
        }

        return (string) $value;
    }
}
