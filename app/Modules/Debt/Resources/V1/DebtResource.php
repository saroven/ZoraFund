<?php

namespace App\Modules\Debt\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class DebtResource extends BaseApiResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        $total = (float) $this->total_amount;
        $current = (float) $this->current_balance;
        $paid = max(0, $total - $current);
        $progress = $total > 0 ? round(($paid / $total) * 100, 1) : 0;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'type' => $this->type ?? 'loan',
            'lender' => $this->lender_name,
            'total_amount' => $this->formatAmount($total),
            'original_balance' => $this->formatAmount($total),
            'current_balance' => $this->formatAmount($current),
            'paid_amount' => $this->formatAmount($paid),
            'progress_percentage' => $progress,
            'interest_rate' => (float) ($this->interest_rate ?? 0),
            'minimum_payment' => $this->formatAmount($this->minimum_payment ?? 0),
            'next_payment_date' => $this->next_payment_date?->format('Y-m-d') ?? $this->formatDate($this->next_payment_date),
            'start_date' => $this->start_date?->format('Y-m-d') ?? $this->formatDate($this->start_date),
            'tenure_months' => $this->tenure_months ? (int) $this->tenure_months : null,
            'last_paid_at' => $this->last_paid_at?->toIso8601String(),
            'is_overdue' => (bool) ($this->is_overdue ?? false),
            'days_until_due' => $this->days_until_due,
            'status' => $this->status ?? 'active',
            'notes' => $this->notes,
            'payments' => $this->whenLoaded('payments', function () {
                return $this->payments->map(fn ($payment) => [
                    'id' => $payment->id,
                    'amount' => $this->formatAmount($payment->amount),
                    'principal_amount' => $this->formatAmount($payment->principal_amount ?? $payment->amount),
                    'interest_amount' => $this->formatAmount($payment->interest_amount ?? 0),
                    'payment_date' => $this->formatDate($payment->payment_date),
                    'notes' => $payment->notes,
                ]);
            }),
            ...$this->timestamps(),
        ];
    }
}
