<?php

namespace App\Modules\Admin\Models;

use App\Models\User;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['action', 'target_type', 'target_id', 'details', 'ip_address', 'user_agent'])]
class AdminActivityLog extends Model
{
    use HasUuid;

    protected function casts(): array
    {
        return [
            'details' => 'array',
        ];
    }

    public function adminUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_user_id');
    }
}
