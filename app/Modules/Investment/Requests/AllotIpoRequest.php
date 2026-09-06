<?php

namespace App\Modules\Investment\Requests;

use Illuminate\Foundation\Http\FormRequest;

class AllotIpoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'qty' => ['required', 'numeric', 'gt:0'],
            'offer_price' => ['required', 'numeric', 'gte:0'],
        ];
    }
}
