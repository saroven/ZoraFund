<?php

namespace App\Modules\Investment\Models;

use App\Traits\BelongsToUser;
use App\Traits\HasUuid;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class FixedIncome extends Model
{
    use HasUuid, BelongsToUser, SoftDeletes;

    protected $fillable = ['account_id', 'bank', 'kind', 'principal', 'rate', 'start_date', 'maturity_date', 'status'];

    protected function casts(): array
    {
        return [
            'principal' => 'decimal:2', 'rate' => 'decimal:2',
            'start_date' => 'date', 'maturity_date' => 'date',
        ];
    }

    public function accruedAsOf(?string $date = null): float
    {
        $asOf = $date ? new \DateTime($date) : new \DateTime();
        $start = new \DateTime($this->start_date->format('Y-m-d'));
        $end = new \DateTime($this->maturity_date->format('Y-m-d'));
        if ($asOf > $end) $asOf = $end;
        if ($asOf < $start) return 0.0;
        $days = (int) $start->diff($asOf)->format('%a');
        return round((float) $this->principal * ((float) $this->rate / 100) * ($days / 365), 2);
    }
}
