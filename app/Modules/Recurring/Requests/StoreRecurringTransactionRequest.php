<?php

namespace App\Modules\Recurring\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRecurringTransactionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $merge = [];
        if ($this->has('title') && ! $this->has('name')) {
            $merge['name'] = $this->input('title');
        }
        if (! $this->has('type') || empty($this->input('type'))) {
            $merge['type'] = 'expense';
        }
        if ($this->input('frequency') === 'biweekly') {
            $merge['frequency'] = 'fortnightly';
        }
        if ($this->has('account_id') && empty($this->input('account_id'))) {
            $merge['account_id'] = null;
        }
        if ($this->has('category_id') && empty($this->input('category_id'))) {
            $merge['category_id'] = null;
        }
        if (! empty($merge)) {
            $this->merge($merge);
        }
    }

    private function categoryRule(): array
    {
        return [
            'nullable',
            Rule::exists('categories', 'id')->where(function ($q) {
                $q->where('user_id', auth()->id())->orWhere('is_system', true);
            }),
        ];
    }

    public function rules(): array
    {
        return [
            'type' => ['required', 'in:expense,income,transfer'],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'category_id' => $this->categoryRule(),
            'frequency' => ['required', 'in:daily,weekly,biweekly,fortnightly,monthly,quarterly,yearly'],
            'billing_day' => ['nullable', 'integer', 'min:1', 'max:31'],
            'next_due_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:next_due_date'],
            'total_cycles' => ['nullable', 'integer', 'min:1'],
            'reminder_days' => ['nullable', 'integer', 'min:0', 'max:30'],
            'channels' => ['nullable', 'array'],
            'channels.*' => ['in:database,mail,fcm,push'],
            'auto_record' => ['nullable', 'boolean'],
            'account_id' => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'to_account_id' => [
                'nullable',
                Rule::requiredIf($this->input('type') === 'transfer' && $this->boolean('auto_record')),
                'different:account_id',
                Rule::exists('accounts', 'id')->where('user_id', auth()->id()),
            ],
        ];
    }
}
