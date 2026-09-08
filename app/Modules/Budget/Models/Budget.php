<?php

namespace App\Modules\Budget\Models;

use App\Modules\Transaction\Models\Category;
use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Budget extends Model
{
    use BelongsToUser, HasUuid, SoftDeletes;

    // NOTE: user_id is intentionally NOT fillable (assigned directly in BudgetService).
    protected $fillable = [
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
