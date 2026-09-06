<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class BrokerageAccount extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    protected $fillable = ['label', 'broker_name', 'client_code', 'bo_id', 'type', 'fee_rate', 'is_active'];

    protected function casts(): array
    {
        return ['fee_rate' => 'decimal:6', 'is_active' => 'boolean'];
    }
}
