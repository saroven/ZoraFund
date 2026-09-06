<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class ExecutionAllocation extends Model
{
    use HasUuid, BelongsToUser;

    public $timestamps = true;

    protected $fillable = ['trade_execution_id', 'holding_lot_id', 'qty', 'cost_sold'];

    protected function casts(): array
    {
        return ['qty' => 'decimal:8', 'cost_sold' => 'decimal:2'];
    }
}
