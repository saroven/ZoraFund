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

    public function attributes(): array
    {
        return [
            'account_id' => 'liquid account',
            'brokerage_account_id' => 'brokerage account',
            'symbol' => 'symbol',
            'exchange' => 'exchange',
            'side' => 'side',
            'trade_kind' => 'trade kind',
            'qty' => 'quantity',
            'price' => 'price',
            'executed_at' => 'execution date',
        ];
    }

    public function messages(): array
    {
        return [
            'account_id.required' => 'Please select a liquid account.',
            'symbol.required' => 'Please enter a stock symbol (e.g. GP).',
            'qty.required' => 'Please enter the share quantity.',
            'qty.gt' => 'Quantity must be greater than 0.',
            'price.required' => 'Please enter the execution price.',
            'price.gte' => 'Price must be 0 or greater.',
            'executed_at.required' => 'Please select the execution date.',
            'executed_at.before_or_equal' => 'Execution date cannot be in the future.',
        ];
    }
}
