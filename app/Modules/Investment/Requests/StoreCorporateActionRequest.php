<?php

namespace App\Modules\Investment\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCorporateActionRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'instrument_id' => ['required', 'uuid', Rule::exists('instruments', 'id')->where('user_id', auth()->id())],
            'type' => ['required', 'in:cash_dividend,stock,right,split,bonus'],
            'ratio' => ['nullable', 'numeric', 'gt:0'],
            'cash_per_share' => ['nullable', 'numeric', 'gte:0'],
            'record_date' => ['required', 'date'],
            'brokerage_account_id' => ['nullable', 'uuid', Rule::exists('brokerage_accounts', 'id')->where('user_id', auth()->id())],
            'account_id' => ['nullable', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'tds_rate' => ['nullable', 'numeric', 'min:0', 'max:1'],
        ];
    }
}
