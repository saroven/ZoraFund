<?php

namespace App\Modules\Insight\Resources\V1;

use App\Http\Resources\BaseApiResource;
use Illuminate\Http\Request;

class InsightResource extends BaseApiResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'message' => $this->description,
            'type' => $this->type,
            'severity' => $this->severity ?? 'info',
            'is_read' => (bool) $this->is_read,
            'data' => $this->data ?? [],
            ...$this->timestamps(),
        ];
    }
}
