<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class HoldingLot extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    protected $fillable = ['brokerage_account_id', 'instrument_id', 'qty', 'unit_cost', 'trade_date', 'status'];

    protected function casts(): array
    {
        return ['qty' => 'decimal:8', 'unit_cost' => 'decimal:8', 'trade_date' => 'date'];
    }

    public function closedQty(): float
    {
        return (float) $this->allocations()->sum('qty');
    }

    public function openQty(): float
    {
        return max(0, round((float) $this->qty - $this->closedQty(), 8));
    }

    public function allocations()
    {
        return $this->hasMany(ExecutionAllocation::class);
    }
}
