<?php

namespace App\Modules\Investment\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ImportTradesRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'brokerage_account_id' => ['required', 'uuid', 'exists:brokerage_accounts,id'],
            'account_id' => ['required', 'uuid', 'exists:accounts,id'],
            'rows' => ['required', 'array', 'max:500'],
            'rows.*.symbol' => ['required', 'string', 'max:50'],
            'rows.*.side' => ['required', 'in:BUY,SELL'],
            'rows.*.qty' => ['required', 'numeric', 'gt:0'],
            'rows.*.price' => ['required', 'numeric', 'gte:0'],
            'rows.*.executed_at' => ['required', 'date', 'before_or_equal:today'],
        ];
    }
}
