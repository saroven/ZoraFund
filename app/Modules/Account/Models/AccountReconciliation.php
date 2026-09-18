<?php

namespace App\Modules\Account\Models;

use App\Modules\Transaction\Models\Transaction;
use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AccountReconciliation extends Model
{
    use BelongsToUser, HasUuid;

    protected $fillable = [
        'account_id',
        'transaction_id',
        'previous_balance',
        'actual_balance',
        'delta',
        'reason',
        'reconciled_at',
    ];

    protected function casts(): array
    {
        return [
            'previous_balance' => 'decimal:2',
            'actual_balance' => 'decimal:2',
            'delta' => 'decimal:2',
            'reconciled_at' => 'date',
        ];
    }

    public function account(): BelongsTo
    {
        return $this->belongsTo(Account::class);
    }

    public function transaction(): BelongsTo
    {
        return $this->belongsTo(Transaction::class);
    }
}

