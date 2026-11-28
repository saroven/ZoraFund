<?php

namespace App\Modules\Goal\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DepositGoalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'amount' => ['required', 'numeric', 'min:0.01'],
            'account_id' => ['nullable', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ];
    }
}
