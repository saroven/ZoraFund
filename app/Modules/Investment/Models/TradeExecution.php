<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class TradeExecution extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    protected $fillable = [
        'brokerage_account_id', 'instrument_id', 'holding_lot_id', 'account_id',
        'side', 'trade_kind', 'qty', 'price',
        'brokerage', 'ait', 'laga', 'net_amount',
        'executed_at', 'reference', 'notes',
    ];

    protected function casts(): array
    {
        return [
            'qty' => 'decimal:8', 'price' => 'decimal:8',
            'brokerage' => 'decimal:2', 'ait' => 'decimal:2',
            'laga' => 'decimal:2', 'net_amount' => 'decimal:2',
            'executed_at' => 'date',
        ];
    }

    public function allocations()
    {
        return $this->hasMany(ExecutionAllocation::class);
    }

    public function instrument()
    {
        return $this->belongsTo(Instrument::class);
    }
}
