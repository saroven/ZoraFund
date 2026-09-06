<?php

namespace App\Modules\Investment\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateMarketConfigRequest extends FormRequest
{
    public function authorize(): bool { return true; }

    public function rules(): array
    {
        return [
            'ait_rate' => ['required', 'numeric', 'min:0', 'max:0.01'],
            'laga_rate' => ['required', 'numeric', 'min:0', 'max:0.01'],
            'laga_block_rate' => ['required', 'numeric', 'min:0', 'max:0.01'],
            'bond_fee_flat' => ['required', 'numeric', 'min:0', 'max:10000'],
        ];
    }
}
