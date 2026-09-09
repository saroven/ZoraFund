<?php

namespace App\Modules\HealthScore\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Prunable;
use Illuminate\Support\Carbon;

class HealthScoreSnapshot extends Model
{
    use BelongsToUser, HasUuid, Prunable;

    protected $fillable = [
        'user_id',
        'score',
        'grade',
        'savings_rate_score',
        'emergency_fund_score',
        'debt_to_income_score',
        'goal_progress_score',
        'snapshot_date',
        'period_type',
    ];

    protected function casts(): array
    {
        return [
            'score' => 'integer',
            'savings_rate_score' => 'integer',
            'emergency_fund_score' => 'integer',
            'debt_to_income_score' => 'integer',
            'goal_progress_score' => 'integer',
        ];
    }

    /**
     * Always format snapshot_date as Y-m-d string.
     */
    protected function snapshotDate(): Attribute
    {
        return Attribute::make(
            get: fn ($value) => $value ? Carbon::parse($value)->format('Y-m-d') : null,
            set: fn ($value) => $value ? Carbon::parse($value)->format('Y-m-d') : null,
        );
    }

    // ─── Scopes ────────────────────────────────────────────

    public function scopeDaily(Builder $query): Builder
    {
        return $query->where('period_type', 'daily');
    }

    public function scopeMonthly(Builder $query): Builder
    {
        return $query->where('period_type', 'monthly');
    }

    public function scopeDateRange(Builder $query, $from, $to): Builder
    {
        return $query->whereBetween('snapshot_date', [$from, $to]);
    }

    // ─── Pruning ───────────────────────────────────────────

    public function prunable(): Builder
    {
        // Auto-prune daily snapshots older than 180 days
        return static::where('period_type', 'daily')
            ->where('created_at', '<=', now()->subDays(180));
    }
}
