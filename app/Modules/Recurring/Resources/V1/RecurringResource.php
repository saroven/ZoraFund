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
            'user_id' => $this->user_id,
            'account_id' => $this->account_id,
            'to_account_id' => $this->to_account_id,
            'category_id' => $this->category_id,
            'name' => $this->name,
            'description' => $this->description,
            'type' => $this->type,
            'amount' => $this->formatAmount($this->amount),
            'frequency' => $this->frequency,
            'end_date' => $this->end_date?->format('Y-m-d') ?? $this->formatDate($this->end_date),
            'next_due_date' => $this->next_due_date?->format('Y-m-d') ?? $this->formatDate($this->next_due_date),
            'last_paid_date' => $this->last_paid_date?->format('Y-m-d') ?? $this->formatDate($this->last_paid_date),
            'status' => $this->status,
            'auto_record' => (bool) $this->auto_record,
            'channels' => $this->channels,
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
