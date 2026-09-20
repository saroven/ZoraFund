<?php

namespace App\Modules\Account\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ReconcileAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'actual_balance' => ['required', 'numeric', 'between:-9999999999.99,9999999999.99'],
            'reason' => ['nullable', 'string', 'max:255'],
            'reconciliation_date' => ['nullable', 'date'],
        ];
    }
}
