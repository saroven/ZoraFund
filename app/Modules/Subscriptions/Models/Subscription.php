<?php

namespace App\Modules\Subscriptions\Models;

use App\Modules\Account\Models\Account;
use App\Traits\HasUuid;
use App\Traits\BelongsToUser;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Subscription extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    // NOTE: user_id is intentionally NOT fillable (BelongsToUser trait covers web creates).
    protected $fillable = [
        'account_id',
        'category_id',
        'name',
        'description',
        'amount',
        'frequency',
        'billing_day',
        'next_due_date',
        'last_paid_date',
        'status',
        'auto_record',
        'reminder_days',
        'metadata',
    ];

    protected $appends = [
        'days_until_due',
        'is_overdue',
        'is_due_soon',
        'monthly_cost',
        'yearly_cost',
    ];

    protected function casts(): array
    {
        return [
            'amount'         => 'decimal:2',
            'next_due_date'  => 'date',
            'last_paid_date' => 'date',
            'auto_record'    => 'boolean',
            'billing_day'    => 'integer',
            'reminder_days'  => 'integer',
            'metadata'       => 'array',
        ];
    }

    // ─── Relationships ──────────────────────────────────────

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Transaction\Models\Category::class);
    }

    // ─── Scopes ─────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeOverdue($query)
    {
        return $query->where('status', 'active')
                     ->where('next_due_date', '<', now()->toDateString());
    }

    public function scopeDueSoon($query, int $days = 7)
    {
        return $query->where('status', 'active')
                     ->whereBetween('next_due_date', [
                         now()->toDateString(),
                         now()->addDays($days)->toDateString(),
                     ]);
    }

    // ─── Accessors ───────────────────────────────────────────

    public function getDaysUntilDueAttribute(): int
    {
        return (int) now()->startOfDay()->diffInDays($this->next_due_date, false);
    }

    public function getIsOverdueAttribute(): bool
    {
        return $this->status === 'active' && $this->next_due_date->isPast();
    }

    public function getIsDueSoonAttribute(): bool
    {
        if ($this->is_overdue) return false;
        return $this->status === 'active' && $this->days_until_due <= $this->reminder_days;
    }

    public function getMonthlyCostAttribute(): float
    {
        return match ($this->frequency) {
            'daily'       => round((float) $this->amount * 30, 2),
            'weekly'      => round((float) $this->amount * 4.33, 2),
            'fortnightly' => round((float) $this->amount * 2.17, 2),
            'monthly'     => (float) $this->amount,
            'quarterly'   => round((float) $this->amount / 3, 2),
            'yearly'      => round((float) $this->amount / 12, 2),
            default       => (float) $this->amount,
        };
    }

    public function getYearlyCostAttribute(): float
    {
        return round($this->monthly_cost * 12, 2);
    }

    // ─── Next Due Date Advancement ───────────────────────────

    public function advanceNextDueDate(): self
    {
        $this->next_due_date = match ($this->frequency) {
            'daily'       => $this->next_due_date->addDay(),
            'weekly'      => $this->next_due_date->addWeek(),
            'fortnightly' => $this->next_due_date->addWeeks(2),
            'monthly'     => $this->next_due_date->addMonth(),
            'quarterly'   => $this->next_due_date->addMonths(3),
            'yearly'      => $this->next_due_date->addYear(),
            default       => $this->next_due_date->addMonth(),
        };

        return $this;
    }
}
