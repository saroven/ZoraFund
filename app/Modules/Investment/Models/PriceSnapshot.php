<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class PriceSnapshot extends Model
{
    use HasUuid, BelongsToUser;

    protected $fillable = ['instrument_id', 'price_date', 'close', 'source'];

    protected function casts(): array
    {
        return ['price_date' => 'date', 'close' => 'decimal:8'];
    }
}
