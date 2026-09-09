<?php

namespace App\Modules\Account\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $merge = [];
        if ($this->has('balance') && ! $this->has('initial_balance')) {
            $merge['initial_balance'] = $this->input('balance');
        }
        if ($this->has('institution_name') && ! $this->has('provider')) {
            $merge['provider'] = $this->input('institution_name');
        }
        if ($this->has('type')) {
            $type = strtolower((string) $this->input('type'));
            $map = [
                'checking' => 'bank',
                'savings' => 'bank',
                'loan' => 'other',
            ];
            if (isset($map[$type])) {
                $merge['type'] = $map[$type];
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
            'type' => ['required', 'in:cash,bank,wallet,credit_card,investment,other,checking,savings,loan'],
            'provider' => ['nullable', 'string', 'max:255'],
            'account_number' => ['nullable', 'string', 'max:255'],
            'initial_balance' => ['required', 'numeric', 'min:0', 'max:9999999999.99'],
            'currency' => ['nullable', 'string', 'size:3'],
            'is_active' => ['boolean'],
            'include_in_net_worth' => ['boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    public function messages(): array
    {
        return [
            'initial_balance.max' => 'The initial balance cannot exceed 9,999,999,999.99.',
        ];
    }
}
