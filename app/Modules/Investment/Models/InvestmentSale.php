<?php

namespace App\Modules\Investment\Models;

use App\Traits\HasUuid;
use App\Traits\BelongsToUser;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class InvestmentSale extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    protected $fillable = [
        'investment_id',
        'credit_account_id',
        'quantity_sold',
        'sell_price',
        'gross_proceeds',
        'cost_basis',
        'realized_gain',
        'realized_gain_percentage',
        'sell_date',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'quantity_sold' => 'decimal:8',
            'sell_price' => 'decimal:8',
            'gross_proceeds' => 'decimal:2',
            'cost_basis' => 'decimal:2',
            'realized_gain' => 'decimal:2',
            'realized_gain_percentage' => 'decimal:2',
            'sell_date' => 'date',
        ];
    }

    // ─── Relationships ─────────────────────────────────────

    public function investment(): BelongsTo
    {
        return $this->belongsTo(Investment::class);
    }

    public function creditAccount(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Account\Models\Account::class, 'credit_account_id');
    }
}
