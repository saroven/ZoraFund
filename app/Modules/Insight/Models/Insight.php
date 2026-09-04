<?php

namespace App\Modules\Insight\Models;

use App\Traits\HasUuid;
use App\Traits\BelongsToUser;
use Illuminate\Database\Eloquent\Model;

class Insight extends Model
{
    use HasUuid, BelongsToUser;

    // NOTE: user_id stays fillable here: rows are created by queue jobs
    // (CalculateInsightsJob) where no auth context exists for the trait.
    // No request validation path accepts user_id.
    protected $fillable = [
        'user_id',
        'type',
        'title',
        'description',
        'severity',
        'data',
        'is_read',
        'is_actionable',
        'action_url',
        'expires_at',
    ];

    protected function casts(): array
    {
        return [
            'data' => 'array',
            'is_read' => 'boolean',
            'is_actionable' => 'boolean',
            'expires_at' => 'datetime',
        ];
    }

    // ─── Scopes ────────────────────────────────────────────

    public function scopeUnread($query)
    {
        return $query->where('is_read', false);
    }

    public function scopeActive($query)
    {
        return $query->where(function ($q) {
            $q->whereNull('expires_at')
              ->orWhere('expires_at', '>', now());
        });
    }

    public function scopeOfSeverity($query, string $severity)
    {
        return $query->where('severity', $severity);
    }

    public function scopeCritical($query)
    {
        return $query->where('severity', 'critical');
    }

    // ─── Helpers ───────────────────────────────────────────

    public function markAsRead(): void
    {
        $this->update(['is_read' => true]);
    }

    public function isExpired(): bool
    {
        return $this->expires_at && $this->expires_at->isPast();
    }
}
