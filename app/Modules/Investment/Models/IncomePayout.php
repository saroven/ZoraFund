<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class IncomePayout extends Model
{
    use HasUuid, BelongsToUser;

    protected $fillable = ['corporate_action_id', 'account_id', 'gross', 'tds', 'net'];

    protected function casts(): array
    {
        return ['gross' => 'decimal:2', 'tds' => 'decimal:2', 'net' => 'decimal:2'];
    }
}
