<?php

namespace App\Modules\Goal\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Goal extends Model
{
    use BelongsToUser, HasUuid, SoftDeletes;

    // NOTE: user_id is intentionally NOT fillable (BelongsToUser trait covers web creates).
    protected $fillable = [
        'name',
        'description',
        'target_amount',
        'current_amount',
        'currency',
        'target_date',
        'status',
        'priority',
        'metadata',
    ];

    protected $appends = [
        'progress_percentage',
        'remaining_amount',
        'days_remaining',
        'is_overdue',
        'is_on_track',
    ];

    protected function casts(): array
    {
        return [
            'target_amount' => 'decimal:2',
            'current_amount' => 'decimal:2',
            'target_date' => 'date',
            'metadata' => 'array',
        ];
    }

    // ─── Scopes ────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', 'completed');
    }

    // ─── Accessors ─────────────────────────────────────────

    public function getProgressPercentageAttribute(): float
    {
        if ($this->target_amount <= 0) {
            return 0;
        }

        return min(100, round(($this->current_amount / $this->target_amount) * 100, 1));
    }

    public function getRemainingAmountAttribute(): float
    {
        return max(0, $this->target_amount - $this->current_amount);
    }

    public function getDaysRemainingAttribute(): ?int
    {
        if (! $this->target_date) {
            return null;
        }

        return (int) ceil(now()->diffInSeconds($this->target_date->endOfDay(), false) / 86400);
    }

    public function getIsOverdueAttribute(): bool
    {
        if (! $this->target_date) {
            return false;
        }

        return $this->target_date->endOfDay()->isPast() && $this->status === 'active';
    }

    public function getIsOnTrackAttribute(): bool
    {
        if (! $this->target_date || $this->target_amount <= 0) {
            return true;
        }

        $totalDays = max(1, (int) ceil($this->created_at->diffInSeconds($this->target_date->endOfDay()) / 86400));
        $elapsedDays = max(0, (int) floor($this->created_at->diffInSeconds(now()) / 86400));

        $expectedProgress = ($elapsedDays / $totalDays) * 100;

        return $this->progress_percentage >= $expectedProgress * 0.8; // 80% threshold
    }
}
