<?php

namespace App\Modules\Snapshot\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Prunable;

class Snapshot extends Model
{
    use BelongsToUser, HasUuid, Prunable;

    // NOTE: user_id stays fillable here: rows are created by queue jobs
    // (GenerateDailySnapshotJob) where no auth context exists for the trait.
    // No request validation path accepts user_id.
    protected $fillable = [
        'user_id',
        'total_net_worth',
        'total_income',
        'total_expense',
        'total_balance',
        'total_accounts',
        'total_transactions',
        'account_breakdown',
        'category_breakdown',
        'snapshot_date',
        'period_type',
    ];

    protected function casts(): array
    {
        return [
            'total_net_worth' => 'decimal:2',
            'total_income' => 'decimal:2',
            'total_expense' => 'decimal:2',
            'total_balance' => 'decimal:2',
            'total_accounts' => 'integer',
            'total_transactions' => 'integer',
            'account_breakdown' => 'array',
            'category_breakdown' => 'array',
            'snapshot_date' => 'date',
        ];
    }

    // ─── Scopes ────────────────────────────────────────────

    public function scopeDaily($query)
    {
        return $query->where('period_type', 'daily');
    }

    public function scopeWeekly($query)
    {
        return $query->where('period_type', 'weekly');
    }

    public function scopeMonthly($query)
    {
        return $query->where('period_type', 'monthly');
    }

    public function scopeDateRange($query, $from, $to)
    {
        return $query->whereBetween('snapshot_date', [$from, $to]);
    }

    // ─── Pruning ───────────────────────────────────────────

    public function prunable(): Builder
    {
        // Prune daily snapshots older than 30 days
        return static::where('period_type', 'daily')
            ->where('created_at', '<=', now()->subDays(30));
    }
}
