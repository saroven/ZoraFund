<?php

namespace App\Modules\Investment\Requests;

use App\Modules\Account\Models\Account;
use App\Modules\Investment\Models\Investment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreInvestmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return auth()->check();
    }

    public function rules(): array
    {
        $baseCurrency = config('app.currency', 'BDT');

        return [
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', 'string', Rule::in(Investment::TYPES)],
            'symbol' => [
                Rule::requiredIf(fn() => in_array($this->input('type'), Investment::GROUPABLE_TYPES)),
                'nullable',
                'string',
                'max:50',
            ],
            'quantity' => ['required', 'numeric', 'gt:0'],
            'buy_price' => ['required', 'numeric', 'gte:0'],
            'current_price' => ['required', 'numeric', 'gte:0'],
            'currency' => ['required', 'string', Rule::in([$baseCurrency])],
            'account_id' => [
                'nullable',
                'uuid',
                Rule::exists('accounts', 'id')
                    ->where('user_id', auth()->id())
                    ->whereIn('type', Account::LIQUID_TYPES),
            ],
            'purchase_date' => ['nullable', 'date'],
            'maturity_date' => ['nullable', 'date', 'after_or_equal:purchase_date'],
            'expected_return_rate' => ['nullable', 'numeric', 'gte:0', 'lte:100'],
            'notes' => ['nullable', 'string'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $accountId = $this->input('account_id');
            $quantity = (float) $this->input('quantity', 0);
            $buyPrice = (float) $this->input('buy_price', 0);
            $totalInvested = $quantity * $buyPrice;

            if ($accountId && $totalInvested > 0) {
                $account = Account::where('user_id', auth()->id())->find($accountId);
                if ($account && (float) $account->balance < $totalInvested) {
                    $validator->errors()->add('account_id', 'Insufficient liquid account balance for this investment purchase.');
                }
            }
        });
    }
}
