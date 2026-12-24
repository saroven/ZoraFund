<?php

namespace App\Modules\Transaction\Requests;

use App\Modules\Transaction\Models\Transaction;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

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
            'account_id' => ['sometimes', 'required', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id())->whereNull('deleted_at')],
            'to_account_id' => ['nullable', 'required_if:type,transfer', 'uuid', Rule::exists('accounts', 'id')->where('user_id', auth()->id())->whereNull('deleted_at'), 'different:account_id'],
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

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $v) {
            $tx = $this->route('transaction');
            if (! $tx instanceof Transaction) {
                return;
            }

            $resultingType = $this->input('type', $tx->type);
            $resultingAccountId = $this->input('account_id', $tx->account_id);
            $resultingToAccountId = $this->exists('to_account_id')
                ? $this->input('to_account_id')
                : $tx->to_account_id;

            if ($resultingType === 'transfer') {
                if (empty($resultingToAccountId)) {
                    $v->errors()->add('to_account_id', 'Destination account is required for transfers.');
                } elseif ($resultingToAccountId === $resultingAccountId) {
                    $v->errors()->add('to_account_id', 'Destination account must be different from source account.');
                }
            }
        });
    }
}
