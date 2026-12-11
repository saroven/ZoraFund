<?php

namespace App\Modules\Contact\Models;

use App\Modules\Debt\Models\Debt;
use App\Modules\Lending\Models\Lending;
use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Contact extends Model
{
    use BelongsToUser, HasUuid, SoftDeletes;

    protected $fillable = [
        'name',
        'phone',
        'email',
        'relationship',
        'notes',
    ];

    protected $appends = [
        'they_owe_you',
        'you_owe_them',
        'net_balance',
    ];

    // ─── Relationships ──────────────────────────────────────

    public function lendings(): HasMany
    {
        return $this->hasMany(Lending::class, 'contact_id')
            ->orderBy('lent_on', 'desc');
    }

    public function debts(): HasMany
    {
        return $this->hasMany(Debt::class, 'contact_id')
            ->orderBy('created_at', 'desc');
    }

    // ─── Computed Accessors ─────────────────────────────────

    public function getTheyOweYouAttribute(): float
    {
        $lendings = $this->relationLoaded('lendings')
            ? $this->lendings->where('status', 'active')
            : $this->lendings()->where('status', 'active')->get();

        return round((float) $lendings->sum('outstanding_balance'), 2);
    }

    public function getYouOweThemAttribute(): float
    {
        $debts = $this->relationLoaded('debts')
            ? $this->debts->where('status', '!=', 'paid_off')
            : $this->debts()->where('status', '!=', 'paid_off')->get();

        return round((float) $debts->sum('current_balance'), 2);
    }

    /**
     * Positive = they owe you net; Negative = you owe them net.
     */
    public function getNetBalanceAttribute(): float
    {
        return round($this->they_owe_you - $this->you_owe_them, 2);
    }
}
