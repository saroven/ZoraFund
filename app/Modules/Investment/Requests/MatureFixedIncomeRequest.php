<?php

namespace App\Modules\Investment\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MatureFixedIncomeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'account_id' => ['required', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'penalty_rate' => ['nullable', 'numeric', 'min:0', 'max:1'],
        ];
    }
}
