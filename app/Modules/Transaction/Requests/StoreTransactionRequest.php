<?php

namespace App\Modules\Transaction\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('type')) {
            $type = strtolower((string) $this->input('type'));
            if ($type === 'income') {
                $this->merge(['type' => 'credit']);
            } elseif ($type === 'expense') {
                $this->merge(['type' => 'debit']);
            }
        }
    }

    public function rules(): array
    {
        return [
            'account_id' => ['required', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'to_account_id' => ['nullable', 'required_if:type,transfer', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id()), 'different:account_id'],
            'category_id' => [
                'nullable',
                'uuid',
                Rule::exists('categories', 'id')->where(function ($q) {
                    $q->where('user_id', auth()->id())->orWhere('is_system', true);
                }),
            ],
            'type' => ['required', 'in:credit,debit,transfer,income,expense'],
            'debt_id' => ['prohibited'],
            'amount' => ['required', 'numeric', 'min:0.01', 'max:9999999999.99'],
            'description' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'transaction_date' => ['required', 'date', 'before_or_equal:today'],
            'reference' => ['nullable', 'string', 'max:255'],
            'payee' => ['nullable', 'string', 'max:255'],
            'is_recurring' => ['boolean'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
            'receipt' => ['nullable', 'file', 'mimes:jpeg,jpg,png,webp,pdf', 'max:10240'],
        ];
    }

    public function messages(): array
    {
        return [
            'amount.min' => 'The amount must be at least ৳0.01.',
            'amount.max' => 'The amount cannot exceed ৳9,999,999,999.99.',
            'transaction_date.before_or_equal' => 'The transaction date cannot be in the future.',
        ];
    }
}
