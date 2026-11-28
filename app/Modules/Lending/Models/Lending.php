<?php

namespace App\Modules\Lending\Models;

use App\Modules\Account\Models\Account;
use App\Modules\Contact\Models\Contact;
use App\Modules\Transaction\Models\Transaction;
use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Lending extends Model
{
    use BelongsToUser, HasUuid, SoftDeletes;

    // NOTE: user_id is intentionally NOT fillable (BelongsToUser trait covers web creates).
    protected $fillable = [
        'borrower_name',
        'contact_id',
        'borrower_contact',
        'purpose',
        'principal_amount',
        'outstanding_balance',
        'lent_on',
        'due_date',
        'last_repaid_at',
        'last_disbursed_at',
        'status',
        'include_in_net_worth',
        'linked_account_id',
        'color',
        'notes',
    ];

    protected $appends = [
        'recovered_amount',
        'recovery_percentage',
        'is_settled',
        'is_overdue',
        'days_until_due',
    ];

    protected function casts(): array
    {
        return [
            'principal_amount' => 'decimal:2',
            'outstanding_balance' => 'decimal:2',
            'lent_on' => 'date',
            'due_date' => 'date',
            'last_repaid_at' => 'date',
            'last_disbursed_at' => 'date',
            'include_in_net_worth' => 'boolean',
        ];
    }

    // ─── Relationships ──────────────────────────────────────

    public function contact(): BelongsTo
    {
        return $this->belongsTo(Contact::class, 'contact_id');
    }

    public function linkedAccount(): BelongsTo
    {
        return $this->belongsTo(Account::class, 'linked_account_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class, 'lending_id')
            ->with('account')
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc');
    }

    public function disbursements(): HasMany
    {
        return $this->hasMany(Transaction::class, 'lending_id')
            ->where('type', 'debit')
            ->with('account')
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc');
    }

    public function repayments(): HasMany
    {
        return $this->hasMany(Transaction::class, 'lending_id')
            ->where('type', 'credit')
            ->with('account')
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc');
    }

    // ─── Scopes ─────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('status', 'active');
    }

    public function scopeSettled($query)
    {
        return $query->where('status', 'settled');
    }

    public function scopeWrittenOff($query)
    {
        return $query->where('status', 'written_off');
    }

    public function scopeOverdue($query)
    {
        return $query->where('status', 'active')
            ->whereNotNull('due_date')
            ->whereDate('due_date', '<', now()->toDateString());
    }

    // ─── Computed Accessors ─────────────────────────────────

    public function getRecoveredAmountAttribute(): float
    {
        return max(0, (float) $this->principal_amount - (float) $this->outstanding_balance);
    }

    public function getRecoveryPercentageAttribute(): float
    {
        if ((float) $this->principal_amount <= 0) {
            return 100.0;
        }

        return min(100, round(($this->recovered_amount / (float) $this->principal_amount) * 100, 1));
    }

    public function getIsSettledAttribute(): bool
    {
        return (float) $this->outstanding_balance <= 0 || $this->status === 'settled';
    }

    public function getIsOverdueAttribute(): bool
    {
        if ($this->status !== 'active' || ! $this->due_date) {
            return false;
        }

        return $this->due_date->copy()->startOfDay()->lt(now()->startOfDay());
    }

    public function getDaysUntilDueAttribute(): ?int
    {
        if (! $this->due_date) {
            return null;
        }

        return (int) now()->startOfDay()->diffInDays($this->due_date, false);
    }
}
