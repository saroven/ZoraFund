<?php

namespace App\Modules\Investment\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTradeRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'brokerage_account_id' => ['nullable', 'uuid', Rule::exists('brokerage_accounts', 'id')->where('user_id', auth()->id())],
            'account_id' => ['required', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'symbol' => ['required', 'string', 'max:50'],
            'exchange' => ['required', 'in:DSE,CSE,NAV,BANK'],
            'side' => ['required', 'in:BUY,SELL'],
            'trade_kind' => ['nullable', 'in:regular,block,bond'],
            'qty' => ['required', 'numeric', 'gt:0'],
            'price' => ['required', 'numeric', 'gte:0'],
            'executed_at' => ['required', 'date', 'before_or_equal:today'],
            'notes' => ['nullable', 'string'],
        ];
    }
}
