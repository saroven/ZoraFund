<?php

namespace App\Modules\Transaction\Models;

use App\Traits\HasUuid;
use App\Traits\BelongsToUser;
use App\Modules\Account\Models\Account;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RecurringRule extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    // NOTE: user_id is intentionally NOT fillable (BelongsToUser trait covers web creates).
    protected $fillable = [
        'account_id',
        'to_account_id',
        'category_id',
        'type',
        'amount',
        'title',
        'payee',
        'frequency',
        'status',
        'start_date',
        'next_due_date',
        'last_posted_at',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'start_date' => 'date',
            'next_due_date' => 'date',
            'last_posted_at' => 'datetime',
        ];
    }

    // ─── Relationships ─────────────────────────────────────

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function toAccount(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'to_account_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    // ─── Scopes ────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeDue($query, $date = null)
    {
        $targetDate = $date ?? now()->toDateString();
        return $query->where('status', 'active')
            ->where('next_due_date', '<=', $targetDate);
    }
}
