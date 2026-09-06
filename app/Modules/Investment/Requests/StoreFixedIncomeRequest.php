<?php

namespace App\Modules\Investment\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreFixedIncomeRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'account_id' => ['required', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'bank' => ['required', 'string', 'max:255'],
            'kind' => ['required', 'in:FDR,DPS,Sanchayapatra,GSEC'],
            'principal' => ['required', 'numeric', 'gt:0'],
            'rate' => ['required', 'numeric', 'gte:0', 'lte:30'],
            'start_date' => ['required', 'date'],
            'maturity_date' => ['required', 'date', 'after:start_date'],
        ];
    }
}
