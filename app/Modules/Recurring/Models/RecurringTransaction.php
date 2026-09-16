<?php

namespace App\Modules\Recurring\Models;

use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Category;
use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class RecurringTransaction extends Model
{
    use BelongsToUser, HasUuid, SoftDeletes;

    // NOTE: user_id is intentionally NOT fillable (BelongsToUser trait covers web creates).
    protected $fillable = [
        'type',
        'account_id',
        'to_account_id',
        'category_id',
        'name',
        'description',
        'amount',
        'frequency',
        'billing_day',
        'next_due_date',
        'last_paid_date',
        'end_date',
        'total_cycles',
        'cycles_completed',
        'status',
        'auto_record',
        'reminder_days',
        'channels',
        'metadata',
    ];

    protected $appends = [
        'days_until_due',
        'is_overdue',
        'is_due_soon',
        'monthly_amount',
        'yearly_amount',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'next_due_date' => 'date',
            'last_paid_date' => 'date',
            'end_date' => 'date',
            'total_cycles' => 'integer',
            'cycles_completed' => 'integer',
            'auto_record' => 'boolean',
            'billing_day' => 'integer',
            'reminder_days' => 'integer',
            'channels' => 'array',
            'metadata' => 'array',
        ];
    }

    // ─── Relationships ──────────────────────────────────────

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'account_id');
    }

    public function toAccount(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'to_account_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    // ─── Helpers ────────────────────────────────────────────

    public function isExpense(): bool
    {
        return $this->type === 'expense';
    }

    public function isIncome(): bool
    {
        return $this->type === 'income';
    }

    public function isTransfer(): bool
    {
        return $this->type === 'transfer';
    }

    // ─── Scopes ─────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeExpenses($query)
    {
        return $query->where('type', 'expense');
    }

    public function scopeIncomes($query)
    {
        return $query->where('type', 'income');
    }

    public function scopeTransfers($query)
    {
        return $query->where('type', 'transfer');
    }

    public function scopeOverdue($query)
    {
        return $query->where('status', 'active')
            ->whereDate('next_due_date', '<', now()->toDateString());
    }

    public function scopeDueSoon($query, int $days = 7)
    {
        return $query->where('status', 'active')
            ->whereDate('next_due_date', '>=', now()->toDateString())
            ->whereDate('next_due_date', '<=', now()->addDays($days)->toDateString());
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
        if ($this->is_overdue) {
            return false;
        }

        return $this->status === 'active' && $this->days_until_due <= $this->reminder_days;
    }

    public function getMonthlyAmountAttribute(): float
    {
        return match ($this->frequency) {
            'daily' => round((float) $this->amount * 30, 2),
            'weekly' => round((float) $this->amount * 4.33, 2),
            'fortnightly' => round((float) $this->amount * 2.17, 2),
            'monthly' => (float) $this->amount,
            'quarterly' => round((float) $this->amount / 3, 2),
            'yearly' => round((float) $this->amount / 12, 2),
            default => (float) $this->amount,
        };
    }

    public function getYearlyAmountAttribute(): float
    {
        return round($this->monthly_amount * 12, 2);
    }

    // ─── Schedule Lifecycle & Advancement ────────────────────

    public function advanceNextDueDate(): self
    {
        $this->cycles_completed++;

        // If target cycles reached, complete the commitment
        if ($this->total_cycles !== null && $this->cycles_completed >= $this->total_cycles) {
            $this->status = 'completed';
        }

        // Preserve initial billing day (fallback to current due day)
        $billingDay = $this->billing_day ?? $this->next_due_date->day;

        $next = match ($this->frequency) {
            'daily' => $this->next_due_date->copy()->addDay(),
            'weekly' => $this->next_due_date->copy()->addWeek(),
            'fortnightly' => $this->next_due_date->copy()->addWeeks(2),
            'monthly' => $this->next_due_date->copy()->addMonthNoOverflow(),
            'quarterly' => $this->next_due_date->copy()->addMonthsNoOverflow(3),
            'yearly' => $this->next_due_date->copy()->addYearNoOverflow(),
            default => $this->next_due_date->copy()->addMonthNoOverflow(),
        };

        if (in_array($this->frequency, ['monthly', 'quarterly', 'yearly'], true)) {
            $targetDay = min($billingDay, $next->daysInMonth);
            $next = $next->setDay($targetDay);
        }

        $this->next_due_date = $next;

        // If end date exceeded, complete the commitment
        if ($this->end_date !== null && $this->next_due_date->isAfter($this->end_date)) {
            $this->status = 'completed';
        }

        return $this;
    }
}
