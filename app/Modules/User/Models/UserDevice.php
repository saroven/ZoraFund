<?php

namespace App\Modules\User\Models;

use App\Models\User;
use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserDevice extends Model
{
    use BelongsToUser, HasUuid;

    protected $fillable = [
        'user_id',
        'device_id',
        'device_name',
        'platform',
        'fcm_token',
        'app_version',
        'last_active_at',
    ];

    protected function casts(): array
    {
        return [
            'last_active_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
