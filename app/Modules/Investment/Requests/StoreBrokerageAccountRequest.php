<?php

namespace App\Modules\Investment\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreBrokerageAccountRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'label' => ['required', 'string', 'max:255'],
            'broker_name' => ['nullable', 'string', 'max:255'],
            'client_code' => ['nullable', 'string', 'max:50'],
            'bo_id' => ['nullable', 'string', 'size:16', 'regex:/^[0-9]{16}$/'],
            'fee_rate' => ['required', 'numeric', 'min:0', 'max:0.02'],
        ];
    }
}
