<?php

namespace App\Modules\Notification\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class ReminderRule extends Model
{
    use BelongsToUser, HasUuid;

    public const TYPES = ['bill_due', 'debt_emi', 'goal_deadline', 'investment_maturity'];

    // NOTE: user_id stays fillable: rows are created by queue jobs /
    // ensureDefaultRules() where no auth context exists for the trait.
    // No request validation path accepts user_id.
    protected $fillable = [
        'user_id',
        'type',
        'enabled',
        'days_before',
        'channels',
        'digest',
    ];

    protected function casts(): array
    {
        return [
            'enabled' => 'boolean',
            'days_before' => 'array',
            'channels' => 'array',
        ];
    }

    // ─── Scopes ──────────────────────────────────────────

    public function scopeEnabled($query)
    {
        return $query->where('enabled', true);
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }
}
