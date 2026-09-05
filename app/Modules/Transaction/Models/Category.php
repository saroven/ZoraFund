<?php

namespace App\Modules\Transaction\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Category extends Model
{
    use HasUuid, BelongsToUser;

    protected static function bootBelongsToUser(): void
    {
        static::creating(function ($model): void {
            if (auth()->check() && empty($model->user_id) && ! $model->is_system) {
                $model->user_id = auth()->id();
            }
        });

        static::addGlobalScope('user', function (\Illuminate\Database\Eloquent\Builder $builder): void {
            if (auth()->check()) {
                $table = $builder->getModel()->getTable();
                $builder->where(function ($query) use ($table) {
                    $query->where($table . '.user_id', auth()->id())
                          ->orWhere($table . '.is_system', true);
                });
            }
        });
    }

    // NOTE: user_id is intentionally NOT fillable (BelongsToUser trait covers web creates).
    protected $fillable = [
        'name',
        'type',
        'color',
        'is_system',
        'sort_order',
    ];

    protected function casts(): array
    {
        return [
            'is_system' => 'boolean',
            'sort_order' => 'integer',
        ];
    }

    // ─── Relationships ─────────────────────────────────────

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class);
    }

    // ─── Scopes ────────────────────────────────────────────

    public function scopeSystem($query)
    {
        return $query->withoutGlobalScope('user')->where('is_system', true);
    }

    public function scopeUserCategories($query, string $userId)
    {
        return $query->withoutGlobalScope('user')->where(function ($q) use ($userId) {
            $q->where('is_system', true)
              ->orWhere('user_id', $userId);
        });
    }

    public function scopeCustom($query, ?string $userId = null)
    {
        return $query->where('is_system', false)->where('user_id', $userId ?? auth()->id());
    }

    public function scopeOfType($query, string $type)
    {
        return $query->where('type', $type);
    }

    public function scopeIncome($query)
    {
        return $query->where('type', 'income');
    }

    public function scopeExpense($query)
    {
        return $query->where('type', 'expense');
    }

    public function scopeTransfer($query)
    {
        return $query->where('type', 'transfer');
    }
}
