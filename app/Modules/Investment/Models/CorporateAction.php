<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class CorporateAction extends Model
{
    use HasUuid, BelongsToUser;

    protected $fillable = ['instrument_id', 'type', 'ratio', 'cash_per_share', 'record_date', 'status'];

    protected function casts(): array
    {
        return ['ratio' => 'decimal:6', 'cash_per_share' => 'decimal:4', 'record_date' => 'date'];
    }
}
