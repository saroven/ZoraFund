<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class IpoApplication extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    protected $fillable = ['instrument_id', 'brokerage_account_id', 'amount_blocked', 'status'];

    protected function casts(): array
    {
        return ['amount_blocked' => 'decimal:2'];
    }
}
