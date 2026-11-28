<?php

namespace App\Modules\Transaction\Models;

use App\Modules\Account\Models\Account;
use App\Modules\Debt\Models\Debt;
use App\Modules\Lending\Models\Lending;
use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

class Transaction extends Model
{
    use BelongsToUser, HasUuid, SoftDeletes;

    // NOTE: user_id is intentionally NOT fillable (see TransactionService@create).
    protected $fillable = [
        'account_id',
        'to_account_id',
        'category_id',
        'debt_id',
        'lending_id',
        'type',
        'amount',
        'description',
        'notes',
        'transaction_date',
        'reference',
        'payee',
        'is_recurring',
        'tags',
        'metadata',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'transaction_date' => 'date',
            'is_recurring' => 'boolean',
            'tags' => 'array',
            'metadata' => 'array',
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

    public function debt(): BelongsTo
    {
        return $this->belongsTo(Debt::class);
    }

    public function lending(): BelongsTo
    {
        return $this->belongsTo(Lending::class);
    }

    // ─── Scopes ────────────────────────────────────────────

    public function scopeCredits($query)
    {
        return $query->where('type', 'credit');
    }

    public function scopeDebits($query)
    {
        return $query->where('type', 'debit');
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }

    public function scopeForAccount($query, string $accountId)
    {
        return $query->where(function ($q) use ($accountId) {
            $q->where('account_id', $accountId)
                ->orWhere('to_account_id', $accountId);
        });
    }

    public function scopeForCategory($query, string $categoryId)
    {
        return $query->where('category_id', $categoryId);
    }

    public function scopeDateRange($query, $from, $to)
    {
        return $query->whereBetween('transaction_date', [$from, $to]);
    }

    public function scopeThisMonth($query)
    {
        return $query->whereMonth('transaction_date', now()->month)
            ->whereYear('transaction_date', now()->year);
    }

    public function scopeThisYear($query)
    {
        return $query->whereYear('transaction_date', now()->year);
    }

    // ─── Helpers ───────────────────────────────────────────

    public function setTransactionDateAttribute($value): void
    {
        if ($value === null || $value === '') {
            $this->attributes['transaction_date'] = $value;

            return;
        }

        try {
            $this->attributes['transaction_date'] = Carbon::parse($value)->toDateString();
        } catch (\Throwable) {
            $this->attributes['transaction_date'] = $value;
        }
    }

    public function isCredit(): bool
    {
        return $this->type === 'credit';
    }

    public function isDebit(): bool
    {
        return $this->type === 'debit';
    }

    public function getSignedAmountAttribute(): float
    {
        return $this->isCredit() ? $this->amount : -$this->amount;
    }

    public function getFormattedAmountAttribute(): string
    {
        $prefix = $this->isCredit() ? '+' : '-';
        $currency = $this->account?->currency ?? $this->user?->currency ?? 'BDT';

        return $prefix.number_format($this->amount, 2).' '.$currency;
    }
}
