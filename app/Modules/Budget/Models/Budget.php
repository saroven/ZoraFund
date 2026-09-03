<?php

namespace App\Modules\Budget\Models;

use App\Traits\HasUuid;
use App\Traits\BelongsToUser;
use App\Modules\Transaction\Models\Category;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Budget extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    protected $fillable = [
        'user_id',
        'category_id',
        'amount',
        'month',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
        ];
    }

    // ─── Relationships ─────────────────────────────────────

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }
}
