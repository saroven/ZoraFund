<?php

namespace App\Modules\Investment\Requests;

use App\Modules\Investment\Models\Investment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateInvestmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        $investment = $this->route('investment');
        return $investment && auth()->id() === $investment->user_id;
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
            'purchase_date' => ['nullable', 'date'],
            'maturity_date' => ['nullable', 'date', 'after_or_equal:purchase_date'],
            'expected_return_rate' => ['nullable', 'numeric', 'gte:0', 'lte:100'],
            'notes' => ['nullable', 'string'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            /** @var Investment $investment */
            $investment = $this->route('investment');

            if ($investment && $investment->account_id) {
                if ($this->has('account_id') && $this->input('account_id') && $this->input('account_id') !== $investment->account_id) {
                    $validator->errors()->add('account_id', 'Linked account cannot be changed after investment creation.');
                }
            }
        });
    }
}
