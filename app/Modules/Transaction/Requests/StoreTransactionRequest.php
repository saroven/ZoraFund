<?php

namespace App\Modules\Transaction\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class StoreTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // "Today" in the viewer's timezone, not server UTC.
        $tz = $this->user()?->timezone ?? config('app.timezone');
        $today = Carbon::now($tz)->toDateString();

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
            'type' => ['required', 'in:credit,debit,transfer'],
            'debt_id' => ['nullable', 'uuid'],
            'amount' => ['required', 'numeric', 'min:0.01', 'max:9999999999.99'],
            'description' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:2000'],
            // Allow up to 1 day in the future to handle timezone mismatches between
            // mobile device timezone and server UTC. Mobile UI enforces today via maximumDate.
            'transaction_date' => ['required', 'date', 'before_or_equal:'.Carbon::now($tz)->addDay()->toDateString()],
            'reference' => ['nullable', 'string', 'max:255'],
            'payee' => ['nullable', 'string', 'max:255'],
            'is_recurring' => ['boolean'],
            'tags' => ['nullable', 'array', 'max:20'],
            'tags.*' => ['string', 'max:50', 'regex:/^[\pL\pM\pN _-]+$/u'],
            'receipt' => ['nullable', 'file', 'mimes:jpeg,jpg,png,webp,pdf', 'max:10240'],
            'fee_amount' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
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
