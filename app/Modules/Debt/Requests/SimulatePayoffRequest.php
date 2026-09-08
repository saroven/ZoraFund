<?php

namespace App\Modules\Debt\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SimulatePayoffRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'extra' => ['nullable', 'numeric', 'min:0', 'max:100000000'],
        ];
    }
}
