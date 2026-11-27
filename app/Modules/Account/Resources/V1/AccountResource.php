<?php

namespace App\Modules\Account\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class AccountResource extends BaseApiResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'name' => $this->name,
            'type' => $this->type,
            'provider' => $this->provider,
            'account_number' => $this->account_number,
            'initial_balance' => $this->formatAmount($this->initial_balance),
            'balance' => $this->formatAmount($this->balance),
            'currency' => $this->currency ?? 'BDT',
            'is_active' => (bool) $this->is_active,
            'include_in_net_worth' => (bool) $this->include_in_net_worth,
            'notes' => $this->notes,
            ...$this->timestamps(),
        ];
    }
}
