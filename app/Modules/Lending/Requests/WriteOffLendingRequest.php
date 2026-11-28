<?php

namespace App\Modules\Lending\Requests;

use Illuminate\Foundation\Http\FormRequest;

class WriteOffLendingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'reason' => ['nullable', 'string', 'max:500'],
        ];
    }
}
