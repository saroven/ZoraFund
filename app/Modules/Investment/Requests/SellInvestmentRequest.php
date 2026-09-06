<?php

namespace App\Modules\Investment\Requests;

use App\Modules\Account\Models\Account;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SellInvestmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        return [
            'quantity_sold' => ['required', 'numeric', 'gt:0'],
            'sell_price' => ['required', 'numeric', 'gt:0'],
            'sell_date' => ['required', 'date', 'before_or_equal:today'],
            'credit_account_id' => [
                'required',
                'uuid',
                Rule::exists('accounts', 'id')
                    ->where('user_id', auth()->id())
                    ->whereIn('type', Account::LIQUID_TYPES),
            ],
            'notes' => ['nullable', 'string'],
        ];
    }
}
