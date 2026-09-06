<?php

namespace App\Modules\Debt\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateDebtRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'type' => ['sometimes', 'in:credit_card,personal_loan,mortgage,car_loan,student_loan,other'],
            'lender_name' => ['nullable', 'string', 'max:255'],
            'total_amount' => ['sometimes', 'numeric', 'min:0.01'],
            'interest_rate' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'minimum_payment' => ['nullable', 'numeric', 'min:0'],
            'due_day' => ['nullable', 'integer', 'min:1', 'max:31'],
            'status' => ['nullable', 'in:active,paid_off,paused'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
