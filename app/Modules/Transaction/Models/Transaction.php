<?php

namespace App\Modules\Transaction\Models;

use App\Traits\HasUuid;
use App\Traits\BelongsToUser;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    // NOTE: user_id is intentionally NOT fillable (see TransactionService@create).
    protected $fillable = [
        'account_id',
        'to_account_id',
        'category_id',
        'debt_id',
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
        return $this->belongsTo(\App\Modules\Account\Models\Account::class);
    }

    public function toAccount(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Account\Models\Account::class, 'to_account_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function debt(): BelongsTo
    {
        return $this->belongsTo(\App\Modules\Debt\Models\Debt::class);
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
        return $prefix . '৳' . number_format($this->amount, 2);
    }
}
