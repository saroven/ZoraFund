<?php

namespace App\Modules\Lending\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLendingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'contact_id' => ['nullable', Rule::exists('contacts', 'id')->where('user_id', auth()->id())],
            'borrower_name' => ['required_without:contact_id', 'nullable', 'string', 'max:255'],
            'borrower_contact' => ['nullable', 'string', 'max:255'],
            'purpose' => ['nullable', 'string', 'max:255'],
            'principal_amount' => ['required', 'numeric', 'min:0.01'],
            'outstanding_balance' => ['nullable', 'numeric', 'min:0', 'lte:principal_amount'],
            'lent_on' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date'],
            'include_in_net_worth' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'account_id' => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ];
    }
}
