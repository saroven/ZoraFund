<?php

namespace App\Modules\Account\Models;

use App\Modules\Transaction\Models\Transaction;
use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Account extends Model
{
    use BelongsToUser, HasUuid, SoftDeletes;

    // NOTE: user_id is intentionally NOT fillable. Web creates rely on the
    // BelongsToUser trait; internal creates assign the owner directly.
    protected $fillable = [
        'name',
        'type',
        'provider',
        'account_number',
        'balance',
        'initial_balance',
        'currency',
        'is_active',
        'include_in_net_worth',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'balance' => 'decimal:2',
            'initial_balance' => 'decimal:2',
            'is_active' => 'boolean',
            'include_in_net_worth' => 'boolean',
        ];
    }

    // ─── Relationships ─────────────────────────────────────

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    // ─── Scopes ────────────────────────────────────────────

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    public function scopeIncludedInNetWorth($query)
    {
        return $query->where('include_in_net_worth', true);
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }

    // ─── Accessors ─────────────────────────────────────────

    public function getFormattedBalanceAttribute(): string
    {
        return number_format($this->balance, 2).' '.$this->currency;
    }
}
