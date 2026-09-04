<?php

namespace App\Modules\Insight\Models;

use App\Traits\HasUuid;
use App\Traits\BelongsToUser;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Prunable;
use Illuminate\Database\Eloquent\Builder;

class Insight extends Model
{
    use HasUuid, BelongsToUser, Prunable;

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

    // ─── Pruning ───────────────────────────────────────────

    public function prunable(): Builder
    {
        // Prune insights that are read and older than 14 days, or expired insights older than 14 days
        return static::where(function ($query) {
            $query->where('is_read', true)
                  ->where('created_at', '<=', now()->subDays(14));
        })->orWhere(function ($query) {
            $query->whereNotNull('expires_at')
                  ->where('expires_at', '<=', now()->subDays(14));
        });
    }
}
