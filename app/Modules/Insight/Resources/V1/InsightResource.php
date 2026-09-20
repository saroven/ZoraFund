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
            'type' => $this->type,
            'severity' => $this->severity ?? 'info',
            'is_read' => (bool) $this->is_read,
            'is_actionable' => (bool) ($this->is_actionable ?? false),
            'action_url' => $this->action_url,
            'expires_at' => $this->formatDate($this->expires_at),
            'data' => $this->data ?? [],
            ...$this->timestamps(),
        ];
    }
}
