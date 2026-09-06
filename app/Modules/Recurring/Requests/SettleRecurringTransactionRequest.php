<?php

namespace App\Modules\Recurring\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SettleRecurringTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'settle_date'        => ['nullable', 'date'],
            'account_id'         => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'to_account_id'      => ['nullable', 'different:account_id', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'record_transaction' => ['nullable', 'boolean'],
        ];
    }
}
