<?php

namespace App\Modules\Transaction\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class TransactionResource extends BaseApiResource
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
            'debt_id' => $this->debt_id,
            'lending_id' => $this->lending_id,
            'type' => $this->type,
            'amount' => $this->formatAmount($this->amount),
            'transaction_date' => $this->transaction_date?->format('Y-m-d') ?? $this->formatDate($this->transaction_date),
            'description' => $this->description,
            'notes' => $this->notes,
            'payee' => $this->payee,
            'reference' => $this->reference,
            'is_recurring' => (bool) $this->is_recurring,
            'tags' => $this->tags ?? [],
            'metadata' => $this->metadata ?? [],
            'receipt_url' => ! empty($this->metadata['receipt_path'])
                ? asset('storage/'.$this->metadata['receipt_path'])
                : ($this->metadata['receipt_url'] ?? null),
            'has_receipt' => ! empty($this->metadata['receipt_path']) || ! empty($this->metadata['receipt_url']),
            'account' => $this->whenLoaded('account', function () {
                return $this->account ? [
                    'id' => $this->account->id,
                    'name' => $this->account->name,
                    'type' => $this->account->type,
                ] : null;
            }),
            'to_account' => $this->whenLoaded('toAccount', function () {
                return $this->toAccount ? [
                    'id' => $this->toAccount->id,
                    'name' => $this->toAccount->name,
                    'type' => $this->toAccount->type,
                ] : null;
            }),
            'category' => $this->whenLoaded('category', function () {
                return $this->category ? [
                    'id' => $this->category->id,
                    'name' => $this->category->name,
                    'type' => $this->category->type,
                    'color' => $this->category->color,
                ] : null;
            }),
            ...$this->timestamps(),
        ];
    }
}
