<?php

namespace App\Modules\Investment\Models;

use App\Traits\HasUuid;
use App\Traits\BelongsToUser;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Investment extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    public const TYPES = [
        'stock',
        'fdr',
        'mutual_fund',
        'real_estate',
        'commodity',
        'crypto',
        'bond',
        'other',
    ];

    public const GROUPABLE_TYPES = [
        'stock',
        'crypto',
        'mutual_fund',
        'bond',
    ];

    protected $fillable = [
        'account_id',
        'name',
        'type',
        'symbol',
        'quantity',
        'buy_price',
        'current_price',
        'total_invested',
        'current_value',
        'currency',
        'purchase_date',
        'maturity_date',
        'expected_return_rate',
        'notes',
    ];

    protected $appends = [
        'remaining_quantity',
        'is_fully_sold',
    ];

    protected function casts(): array
    {
        return [
            'quantity' => 'decimal:8',
            'buy_price' => 'decimal:8',
            'current_price' => 'decimal:8',
            'total_invested' => 'decimal:2',
            'current_value' => 'decimal:2',
            'expected_return_rate' => 'decimal:2',
            'purchase_date' => 'date',
            'maturity_date' => 'date',
        ];
    }

    // ─── Accessors ─────────────────────────────────────────

    public function getGainLossAttribute(): float
    {
        return (float) $this->current_value - (float) $this->total_invested;
    }

    public function getGainLossPercentageAttribute(): float
    {
        if ((float) $this->total_invested <= 0 || (float) $this->buy_price <= 0) {
            return 0.00;
        }

        return round((( (float) $this->current_value - (float) $this->total_invested ) / (float) $this->total_invested) * 100, 2);
    }

    public function getRemainingQuantityAttribute(): float
    {
        // Relies on Eloquent's default SoftDeletes global scope to exclude trashed InvestmentSale rows automatically
        $sold = (float) $this->sales()->sum('quantity_sold');
        $remaining = (float) $this->quantity - $sold;

        return max(0, round($remaining, 8));
    }

    public function getIsFullySoldAttribute(): bool
    {
        return $this->remaining_quantity <= 0;
    }

    // ─── Relationships ─────────────────────────────────────

    public function account(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Account\Models\Account::class);
    }

    public function sales(): HasMany
    {
        return $this->hasMany(InvestmentSale::class);
    }
}
