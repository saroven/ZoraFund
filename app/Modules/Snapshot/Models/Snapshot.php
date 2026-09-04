<?php

namespace App\Modules\Snapshot\Models;

use App\Traits\HasUuid;
use App\Traits\BelongsToUser;
use Illuminate\Database\Eloquent\Model;

class Snapshot extends Model
{
    use HasUuid, BelongsToUser;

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
}
