<?php

namespace App\Modules\Debt\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreDebtRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $merge = [];
        if (! $this->has('type') || empty($this->input('type'))) {
            $merge['type'] = 'other';
        }
        if (! $this->has('total_amount')) {
            if ($this->has('original_balance')) {
                $merge['total_amount'] = $this->input('original_balance');
            } elseif ($this->has('current_balance')) {
                $merge['total_amount'] = $this->input('current_balance');
            }
        }
        if (! empty($merge)) {
            $this->merge($merge);
        }
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', 'in:credit_card,personal_loan,mortgage,car_loan,student_loan,other'],
            'lender_name' => ['nullable', 'string', 'max:255'],
            'contact_id' => ['nullable', Rule::exists('contacts', 'id')->where('user_id', auth()->id())],
            'total_amount' => ['required', 'numeric', 'min:0.01'],
            'current_balance' => ['nullable', 'numeric', 'min:0', 'lte:total_amount'],
            'interest_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'minimum_payment' => ['nullable', 'numeric', 'min:0'],
            'next_payment_date' => ['nullable', 'date'],
            'start_date' => ['nullable', 'date'],
            'tenure_months' => ['nullable', 'integer', 'min:1', 'max:360'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'account_id' => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ];
    }
}
