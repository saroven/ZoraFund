<?php

namespace App\Modules\Notification\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateReminderRuleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('rule'));
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'enabled' => ['sometimes', 'boolean'],
            'days_before' => ['sometimes', 'array', 'max:4'],
            'days_before.*' => ['integer', 'min:0', 'max:30'],
            'channels' => ['sometimes', 'array'],
            'channels.*' => ['in:database,mail,fcm,push'],
            'digest' => ['sometimes', 'in:instant,daily'],
        ];
    }
}
