<?php

namespace App\Modules\Budget\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBudgetRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('year') && $this->has('month') && is_numeric($this->month)) {
            $this->merge([
                'month' => sprintf('%04d-%02d', (int) $this->year, (int) $this->month),
            ]);
        } elseif (! $this->has('month')) {
            $this->merge([
                'month' => now()->format('Y-m'),
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'category_id' => [
                'required',
                Rule::exists('categories', 'id')->where(function ($q) {
                    $q->where('user_id', auth()->id())->orWhere('is_system', true);
                }),
            ],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'month' => ['required', 'string', 'regex:/^\d{4}-\d{2}$/'],
            'notes' => ['nullable', 'string', 'max:500'],
        ];
    }
}
