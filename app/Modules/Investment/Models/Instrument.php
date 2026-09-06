<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class Instrument extends Model
{
    use HasUuid, BelongsToUser;

    protected $fillable = ['symbol', 'exchange', 'category', 'sector', 'name'];

    public function isMarginable(): bool
    {
        return in_array($this->category, ['A', 'B'], true);
    }
}
