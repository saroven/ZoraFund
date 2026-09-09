<?php

namespace App\Modules\Account\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $merge = [];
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
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'type' => ['sometimes', 'required', 'in:cash,bank,wallet,credit_card,investment,other,checking,savings,loan'],
            'provider' => ['nullable', 'string', 'max:255'],
            'account_number' => ['nullable', 'string', 'max:255'],
            'currency' => ['nullable', 'string', 'size:3'],
            'is_active' => ['boolean'],
            'include_in_net_worth' => ['boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
