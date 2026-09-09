<?php

namespace App\Modules\Transaction\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class CategoryResource extends BaseApiResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'type' => $this->type,
            'color' => $this->color ?? '#6B7280',
            'icon' => $this->icon ?? 'folder',
            'is_system' => (bool) $this->is_system,
            ...$this->timestamps(),
        ];
    }
}
