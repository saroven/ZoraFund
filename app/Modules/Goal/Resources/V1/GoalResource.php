<?php

namespace App\Modules\Goal\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class GoalResource extends BaseApiResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        $target = (float) $this->target_amount;
        $current = (float) $this->current_amount;
        $percentage = $target > 0 ? round(min(100, ($current / $target) * 100), 1) : 0;
        $remaining = max(0, $target - $current);

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'name' => $this->name,
            'priority' => $this->priority ?? 'medium',
            'target_amount' => $this->formatAmount($target),
            'current_amount' => $this->formatAmount($current),
            'remaining_amount' => $this->formatAmount($remaining),
            'progress_percentage' => $percentage,
            'target_date' => $this->target_date?->format('Y-m-d') ?? $this->formatDate($this->target_date),
            'status' => $this->status ?? 'active',
            'notes' => $this->notes,
            ...$this->timestamps(),
        ];

    }
}
