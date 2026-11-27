<?php

namespace App\Modules\Budget\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class BudgetResource extends BaseApiResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'category_id' => $this->category_id,
            'category' => $this->whenLoaded('category', function () {
                return $this->category ? [
                    'id' => $this->category->id,
                    'name' => $this->category->name,
                    'color' => $this->category->color,
                ] : null;
            }),
            'month' => $this->month,
            'amount' => $this->formatAmount($this->amount),
            'notes' => $this->notes,
            ...$this->timestamps(),
        ];
    }
}
