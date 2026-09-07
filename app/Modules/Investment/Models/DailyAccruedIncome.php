<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class DailyAccruedIncome extends Model
{
    use HasUuid, BelongsToUser;

    protected $fillable = [
        'investment_type',
        'investment_id',
        'accrued_date',
        'daily_amount',
        'cumulative_amount',
    ];

    protected $casts = [
        'accrued_date' => 'date:Y-m-d',
        'daily_amount' => 'float',
        'cumulative_amount' => 'float',
    ];
}
