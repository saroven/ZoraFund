<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;

class MarketConfig extends Model
{
    use HasUuid, BelongsToUser;

    protected $fillable = ['ait_rate', 'laga_rate', 'laga_block_rate', 'bond_fee_flat'];

    protected function casts(): array
    {
        return [
            'ait_rate' => 'decimal:6', 'laga_rate' => 'decimal:6',
            'laga_block_rate' => 'decimal:6', 'bond_fee_flat' => 'decimal:2',
        ];
    }

    public static function forUser(string $userId): self
    {
        return static::withoutGlobalScopes()->firstOrCreate(
            ['user_id' => $userId],
            [
                'id' => \Illuminate\Support\Str::uuid()->toString(),
                'ait_rate' => 0.0005, 'laga_rate' => 0.00025,
                'laga_block_rate' => 0.000125, 'bond_fee_flat' => 50,
            ]
        );
    }
}
