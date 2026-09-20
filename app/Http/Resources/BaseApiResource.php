<?php

namespace App\Http\Resources;

use Carbon\CarbonInterface;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

abstract class BaseApiResource extends JsonResource
{
    /**
     * Format a monetary value to a consistent float with 2 decimal precision.
     */
    protected function formatAmount(mixed $amount): float
    {
        return round((float) $amount, 2);
    }

    /**
     * Format a date into ISO-8601 string or null.
     */
    protected function formatDate(mixed $date): ?string
    {
        if (empty($date)) {
            return null;
        }

        if ($date instanceof CarbonInterface) {
            return $date->toIso8601String();
        }

        return Carbon::parse($date)->toIso8601String();
    }

    /**
     * Format standard model timestamps.
     */
    protected function timestamps(): array
    {
        return [
            'created_at' => $this->formatDate($this->resource->created_at),
            'updated_at' => $this->formatDate($this->resource->updated_at),
            'deleted_at' => $this->formatDate($this->resource->deleted_at ?? null),
        ];
    }
}
