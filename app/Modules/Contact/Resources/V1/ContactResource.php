<?php

namespace App\Modules\Contact\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class ContactResource extends BaseApiResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'relationship' => $this->relationship,
            'notes' => $this->notes,
            'they_owe_you' => $this->formatAmount($this->they_owe_you ?? 0),
            'you_owe_them' => $this->formatAmount($this->you_owe_them ?? 0),
            'net_balance' => $this->formatAmount($this->net_balance ?? 0),
            'lendings_count' => $this->whenLoaded('lendings', fn () => $this->lendings->count()),
            'debts_count' => $this->whenLoaded('debts', fn () => $this->debts->count()),
            ...$this->timestamps(),
        ];
    }
}
