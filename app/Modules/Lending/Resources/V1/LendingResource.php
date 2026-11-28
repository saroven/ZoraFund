<?php

namespace App\Modules\Lending\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class LendingResource extends BaseApiResource
{
    public function toArray(Request $request): array
    {
        $principal = (float) $this->principal_amount;
        $outstanding = (float) $this->outstanding_balance;
        $recovered = max(0, $principal - $outstanding);
        $progress = $principal > 0 ? round(($recovered / $principal) * 100, 1) : 100.0;

        return [
            'id' => $this->id,
            'user_id' => $this->user_id,
            'contact_id' => $this->contact_id,
            'linked_account_id' => $this->linked_account_id,
            'borrower_name' => $this->borrower_name,
            'borrower_contact' => $this->borrower_contact,
            'purpose' => $this->purpose,
            'principal_amount' => $this->formatAmount($principal),
            'outstanding_balance' => $this->formatAmount($outstanding),
            'recovered_amount' => $this->formatAmount($recovered),
            'recovery_percentage' => $progress,
            'lent_on' => $this->lent_on?->format('Y-m-d') ?? $this->formatDate($this->lent_on),
            'due_date' => $this->due_date?->format('Y-m-d') ?? $this->formatDate($this->due_date),
            'last_repaid_at' => $this->last_repaid_at?->format('Y-m-d') ?? $this->formatDate($this->last_repaid_at),
            'last_disbursed_at' => $this->last_disbursed_at?->format('Y-m-d') ?? $this->formatDate($this->last_disbursed_at),
            'is_overdue' => (bool) ($this->is_overdue ?? false),
            'days_until_due' => $this->days_until_due,
            'status' => $this->status ?? 'active',
            'include_in_net_worth' => (bool) $this->include_in_net_worth,
            'notes' => $this->notes,
            'transactions' => $this->whenLoaded('transactions', function () {
                return $this->transactions->map(fn ($tx) => [
                    'id' => $tx->id,
                    'type' => $tx->type,
                    'action' => $tx->metadata['lending_action'] ?? ($tx->type === 'debit' ? 'disbursement' : 'repayment'),
                    'amount' => $this->formatAmount($tx->amount),
                    'transaction_date' => $this->formatDate($tx->transaction_date),
                    'account_name' => $tx->account?->name,
                    'description' => $tx->description,
                ]);
            }),
            ...$this->timestamps(),
        ];
    }
}
