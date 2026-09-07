<?php

namespace App\Modules\BillReminder\Models;

use App\Traits\HasUuid;
use App\Traits\BelongsToUser;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class BillReminder extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    protected $fillable = [
        'recurring_transaction_id',
        'title',
        'description',
        'amount',
        'due_date',
        'frequency',
        'reminder_days',
        'is_active',
        'is_read',
        'last_notified_at',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'amount'          => 'decimal:2',
            'due_date'        => 'date',
            'reminder_days'   => 'integer',
            'is_active'       => 'boolean',
            'is_read'         => 'boolean',
            'last_notified_at' => 'datetime',
            'metadata'        => 'array',
        ];
    }

    // ─── Relationships ─────────────────────────────────────

    public function recurringTransaction(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Recurring\Models\RecurringTransaction::class, 'recurring_transaction_id');
    }

    // ─── Scopes ────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeUnread($query)
    {
        return $query->where('is_read', false);
    }

    public function scopeDueSoon($query, int $days = 7)
    {
        return $query->where('is_active', true)
                     ->whereDate('due_date', '>=', now()->toDateString())
                     ->whereDate('due_date', '<=', now()->addDays($days)->toDateString());
    }

    public function scopeOverdue($query)
    {
        return $query->where('is_active', true)
                     ->whereDate('due_date', '<', now()->toDateString());
    }

    // ─── Accessors ─────────────────────────────────────────

    public function getDaysUntilDueAttribute(): int
    {
        return (int) now()->startOfDay()->diffInDays($this->due_date, false);
    }

    public function getIsOverdueAttribute(): bool
    {
        return $this->is_active && $this->due_date->isPast();
    }

    public function getIsDueSoonAttribute(): bool
    {
        if ($this->is_overdue) return false;
        return $this->is_active && $this->days_until_due <= $this->reminder_days;
    }
}
