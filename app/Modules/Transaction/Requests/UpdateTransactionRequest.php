<?php

namespace App\Modules\Transaction\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

class UpdateTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $tz = $this->user()?->timezone ?? config('app.timezone');

        return [
            'account_id' => ['sometimes', 'required', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'to_account_id' => ['nullable', 'required_if:type,transfer', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id()), 'different:account_id'],
            'category_id' => [
                'nullable',
                'uuid',
                Rule::exists('categories', 'id')->where(function ($q) {
                    $q->where('user_id', auth()->id())->orWhere('is_system', true);
                }),
            ],
            'type' => ['sometimes', 'required', 'in:credit,debit,transfer'],
            'debt_id' => ['prohibited'],
            'lending_id' => ['prohibited'],
            'fee_amount' => ['nullable', 'numeric', 'min:0', 'max:9999999999.99'],
            'amount' => ['sometimes', 'required', 'numeric', 'min:0.01', 'max:9999999999.99'],
            'description' => ['nullable', 'string', 'max:500'],
            'notes' => ['nullable', 'string', 'max:2000'],
            // Allow up to 1 day in the future to handle timezone mismatches between
            // mobile device timezone and server UTC. Mobile UI enforces today via maximumDate.
            'transaction_date' => ['sometimes', 'required', 'date', 'before_or_equal:'.Carbon::now($tz)->addDay()->toDateString()],
            'reference' => ['nullable', 'string', 'max:255'],
            'payee' => ['nullable', 'string', 'max:255'],
            'is_recurring' => ['boolean'],
            'tags' => ['nullable', 'array', 'max:20'],
            'tags.*' => ['string', 'max:50', 'regex:/^[\pL\pM\pN _-]+$/u'],
            'receipt' => ['nullable', 'file', 'mimes:jpeg,jpg,png,webp,pdf', 'max:10240'],
        ];
    }
}
