<?php

namespace App\Modules\Recurring\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class RecurringResource extends BaseApiResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'title' => $this->name,
            'description' => $this->description,
            'type' => $this->type,
            'amount' => $this->formatAmount($this->amount),
            'frequency' => $this->frequency,
            'start_date' => $this->start_date?->format('Y-m-d') ?? $this->formatDate($this->start_date),
            'end_date' => $this->end_date?->format('Y-m-d') ?? $this->formatDate($this->end_date),
            'next_due_date' => $this->next_due_date?->format('Y-m-d') ?? $this->formatDate($this->next_due_date),
            'last_processed_at' => $this->formatDate($this->last_processed_at),
            'status' => $this->status,
            'auto_process' => (bool) $this->auto_process,
            'is_overdue' => (bool) ($this->is_overdue ?? false),
            'is_due_soon' => (bool) ($this->is_due_soon ?? false),
            'account' => $this->whenLoaded('account', function () {
                return $this->account ? [
                    'id' => $this->account->id,
                    'name' => $this->account->name,
                ] : null;
            }),
            'category' => $this->whenLoaded('category', function () {
                return $this->category ? [
                    'id' => $this->category->id,
                    'name' => $this->category->name,
                    'color' => $this->category->color,
                ] : null;
            }),
            ...$this->timestamps(),
        ];
    }
}
