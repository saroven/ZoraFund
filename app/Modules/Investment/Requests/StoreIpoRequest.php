<?php

namespace App\Modules\Investment\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreIpoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'instrument_id' => ['required', 'uuid', Rule::exists('instruments', 'id')->where('user_id', auth()->id())],
            'brokerage_account_id' => ['required', 'uuid', Rule::exists('brokerage_accounts', 'id')->where('user_id', auth()->id())],
            'amount_blocked' => ['required', 'numeric', 'gt:0'],
        ];
    }
}
