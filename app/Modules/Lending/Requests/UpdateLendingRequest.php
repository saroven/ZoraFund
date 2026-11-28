<?php

namespace App\Modules\Lending\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLendingRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'contact_id' => ['nullable', Rule::exists('contacts', 'id')->where('user_id', auth()->id())],
            'borrower_name' => ['sometimes', 'required', 'string', 'max:255'],
            'borrower_contact' => ['nullable', 'string', 'max:255'],
            'purpose' => ['nullable', 'string', 'max:255'],
            'lent_on' => ['nullable', 'date'],
            'due_date' => ['nullable', 'date'],
            'include_in_net_worth' => ['nullable', 'boolean'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
