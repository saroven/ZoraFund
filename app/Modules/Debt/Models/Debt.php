<?php

namespace App\Modules\Debt\Models;

use App\Modules\Contact\Models\Contact;
use App\Modules\Transaction\Models\Transaction;
use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Debt extends Model
{
    use BelongsToUser, HasUuid, SoftDeletes;

    // NOTE: user_id is intentionally NOT fillable (BelongsToUser trait covers web creates).
    protected $fillable = [
        'name',
        'type',
        'lender_name',
        'contact_id',
        'total_amount',
        'current_balance',
        'interest_rate',
        'minimum_payment',
        'next_payment_date',
        'start_date',
        'tenure_months',
        'last_paid_at',
        'status',
        'color',
        'notes',
        'linked_account_id',
    ];

    protected $appends = [
        'paid_amount',
        'payoff_percentage',
        'is_paid_off',
        'estimated_monthly_interest',
        'is_overdue',
        'days_until_due',
    ];

    protected function casts(): array
    {
        return [
            'total_amount' => 'decimal:2',
            'current_balance' => 'decimal:2',
            'interest_rate' => 'decimal:2',
            'minimum_payment' => 'decimal:2',
            'next_payment_date' => 'date',
            'start_date' => 'date',
            'tenure_months' => 'integer',
            'last_paid_at' => 'datetime',
        ];
    }

    // ─── Relationships ─────────────────────────────────────

    public function contact()
    {
        return $this->belongsTo(Contact::class, 'contact_id');
    }

    public function payments()
    {
        return $this->hasMany(Transaction::class, 'debt_id')
            ->with('account')
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc');
    }

    // ─── Scopes ────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopePaidOff($query)
    {
        return $query->where('status', 'paid_off');
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }

    public function scopeOverdue($query)
    {
        return $query->where('status', 'active')
            ->whereNotNull('next_payment_date')
            ->whereDate('next_payment_date', '<', now()->toDateString());
    }

    public function scopeDueSoon($query, int $days = 7)
    {
        return $query->where('status', 'active')
            ->whereNotNull('next_payment_date')
            ->whereDate('next_payment_date', '>=', now()->toDateString())
            ->whereDate('next_payment_date', '<=', now()->addDays($days)->toDateString());
    }

    // ─── Accessors ─────────────────────────────────────────

    public function getPaidAmountAttribute(): float
    {
        return max(0, (float) $this->total_amount - (float) $this->current_balance);
    }

    public function getPayoffPercentageAttribute(): float
    {
        if ($this->total_amount <= 0) {
            return 100.0;
        }
        $paid = $this->paid_amount;

        return min(100, round(($paid / (float) $this->total_amount) * 100, 1));
    }

    public function getIsPaidOffAttribute(): bool
    {
        return $this->current_balance <= 0 || $this->status === 'paid_off';
    }

    public function getEstimatedMonthlyInterestAttribute(): float
    {
        if (! $this->interest_rate || $this->current_balance <= 0) {
            return 0.0;
        }

        // Monthly interest ~ (current_balance * (APR / 100)) / 12
        return round(((float) $this->current_balance * ((float) $this->interest_rate / 100)) / 12, 2);
    }

    public function getIsOverdueAttribute(): bool
    {
        if ($this->status !== 'active' || ! $this->next_payment_date) {
            return false;
        }

        return $this->next_payment_date->copy()->startOfDay()->lt(now()->startOfDay());
    }

    public function getDaysUntilDueAttribute(): ?int
    {
        if (! $this->next_payment_date) {
            return null;
        }

        return (int) now()->startOfDay()->diffInDays($this->next_payment_date, false);
    }
}
