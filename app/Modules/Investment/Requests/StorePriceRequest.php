<?php

namespace App\Modules\Investment\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePriceRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'instrument_id' => ['required', 'uuid', Rule::exists('instruments', 'id')->where('user_id', auth()->id())],
            'price_date' => ['required', 'date', 'before_or_equal:today'],
            'close' => ['required', 'numeric', 'gte:0'],
        ];
    }
}
