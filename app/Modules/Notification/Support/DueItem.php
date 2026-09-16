<?php

namespace App\Modules\Notification\Support;

use Carbon\Carbon;

/**
 * Read-model DTO. Never persisted — computed live from source modules.
 */
final readonly class DueItem
{
    public function __construct(
        public string $type,          // e.g. bill_due
        public string $payableType,   // e.g. recurring
        public string $payableId,
        public string $title,
        public ?float $amount,
        public Carbon $dueDate,
        public string $actionUrl,
        public ?string $meta = null,
        /** Per-payable delivery override. NULL = inherit the rule channels. */
        public ?array $channels = null,
    ) {}

    public function daysUntilDue(): int
    {
        return (int) Carbon::now()->startOfDay()->diffInDays($this->dueDate->copy()->startOfDay(), false);
    }

    public function isOverdue(): bool
    {
        return $this->dueDate->copy()->startOfDay()->isBefore(Carbon::today());
    }

    public function severity(): string
    {
        if ($this->isOverdue()) {
            return 'critical';
        }
        if ($this->daysUntilDue() <= 1) {
            return 'warning';
        }

        return 'info';
    }

    /** Stable idempotency key: type:payable:id:YYYY-MM-DD */
    public function dedupeKey(): string
    {
        return sprintf('%s:%s:%s:%s', $this->type, $this->payableType, $this->payableId, $this->dueDate->toDateString());
    }

    public function toArray(): array
    {
        $days = $this->daysUntilDue();

        return [
            'type' => $this->type,
            'payable_type' => $this->payableType,
            'payable_id' => $this->payableId,
            'title' => $this->title,
            'amount' => $this->amount,
            'due_date' => $this->dueDate->toDateString(),
            'days_until_due' => $days,
            'is_overdue' => $this->isOverdue(),
            'severity' => $this->severity(),
            'action_url' => $this->actionUrl,
            'meta' => $this->meta,
            'channels' => $this->channels,
            'dedupe_key' => $this->dedupeKey(),
        ];
    }
}
