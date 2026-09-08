<?php

namespace App\Modules\Notification\Services;

use App\Models\User;
use App\Modules\Notification\Adapters\RecurringDueAdapter;
use App\Modules\Notification\Models\ReminderRule;
use App\Modules\Notification\Notifications\DueDateNotification;
use App\Modules\Notification\Notifications\ReminderDigestNotification;
use App\Modules\Notification\Support\DueItem;
use Carbon\Carbon;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Single orchestrator for due-date reminders.
 *
 * Web callers use the auth-scoped helpers (upcoming/summary/calendar).
 * Queue callers use the explicit-$userId methods (no auth dependency).
 */
class ReminderService
{
    /** @var array<class-string> */
    private array $adapters = [
        RecurringDueAdapter::class,
        // Future: DebtDueAdapter::class, GoalDueAdapter::class, InvestmentDueAdapter::class
    ];

    public const DEFAULTS = [
        'bill_due' => ['days_before' => [3, 1, 0], 'channels' => ['database', 'mail'], 'digest' => 'daily'],
        'debt_emi' => ['days_before' => [3, 1, 0], 'channels' => ['database', 'mail'], 'digest' => 'daily'],
        'goal_deadline' => ['days_before' => [7, 3, 1], 'channels' => ['database'], 'digest' => 'daily'],
        'investment_maturity' => ['days_before' => [7, 3, 1], 'channels' => ['database', 'mail'], 'digest' => 'daily'],
    ];

    // ─── Queue-safe core (explicit user id, no auth()) ──────────

    public function ensureDefaultRules(string $userId): void
    {
        $existingTypes = ReminderRule::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->pluck('type')
            ->all();

        foreach (self::DEFAULTS as $type => $defaults) {
            if (! in_array($type, $existingTypes, true)) {
                ReminderRule::withoutGlobalScopes()->create([
                    'user_id' => $userId,
                    'type' => $type,
                    'enabled' => true,
                    'days_before' => $defaults['days_before'],
                    'channels' => $defaults['channels'],
                    'digest' => $defaults['digest'],
                ]);
            }
        }
    }

    /** @return Collection<int, DueItem> */
    public function dueForUser(string $userId, int $lookaheadDays = 14): Collection
    {
        $from = Carbon::today();
        $to = Carbon::today()->addDays($lookaheadDays);

        return collect($this->adapters)
            ->flatMap(fn (string $adapter) => $adapter::dueBetween($userId, $from, $to))
            ->sortBy(fn (DueItem $d) => $d->dueDate->timestamp)
            ->values();
    }

    /**
     * Apply per-type rules: keep overdue always, otherwise keep only items
     * whose days-until-due is in the user's days_before list.
     *
     * @param  Collection<int, DueItem>  $due
     * @return Collection<int, DueItem>
     */
    public function applyRules(string $userId, Collection $due): Collection
    {
        $this->ensureDefaultRules($userId);

        $rules = ReminderRule::withoutGlobalScopes()
            ->where('user_id', $userId)->enabled()->get()->keyBy('type');

        return $due->filter(function (DueItem $item) use ($rules) {
            $rule = $rules->get($item->type);
            if (! $rule) {
                return false;
            }
            if ($item->isOverdue()) {
                return true;
            }

            return in_array($item->daysUntilDue(), $rule->days_before ?? [], false);
        })->values();
    }

    /**
     * Upsert one database notification per due item (idempotent via dedupe_key).
     * Sends mail instantly, or defers to a single daily digest per rule.digest.
     */
    public function buildAndNotify(string $userId): int
    {
        $user = User::find($userId);
        if (! $user || ! $user->email) {
            return 0;
        }

        $this->ensureDefaultRules($userId);

        $maxWindow = (int) collect(self::DEFAULTS)->flatMap(fn ($d) => $d['days_before'])->max();
        $due = $this->applyRules($userId, $this->dueForUser($userId, max($maxWindow, 1)));

        $rules = ReminderRule::withoutGlobalScopes()
            ->where('user_id', $userId)->enabled()->get()->keyBy('type');

        $created = 0;
        $digestItems = collect();

        foreach ($due as $item) {
            $rule = $rules->get($item->type);
            if (! $rule) {
                continue;
            }

            $existing = $this->findNotification($userId, $item->dedupeKey());
            if (! $existing) {
                $user->notify(new DueDateNotification($item, ['database']));
                $created++;
            }

            $channels = $rule->channels ?? ['database'];
            if (in_array('mail', $channels, true)) {
                if (($rule->digest ?? 'daily') === 'instant') {
                    $user->notify(new DueDateNotification($item, ['mail']));
                } else {
                    $digestItems->push($item);
                }
            }
        }

        if ($digestItems->isNotEmpty()) {
            // One mail per run max: skip if a digest was already sent today.
            $sentToday = DatabaseNotification::where('notifiable_type', User::class)
                ->where('notifiable_id', $userId)
                ->where('type', ReminderDigestNotification::class)
                ->whereDate('created_at', Carbon::today())
                ->exists();

            if (! $sentToday) {
                $user->notify(new ReminderDigestNotification($digestItems->all()));
            }
        }

        return $created;
    }

    public function dismissForPayable(string $userId, string $payableType, string $payableId): void
    {
        $candidates = DatabaseNotification::where('notifiable_type', User::class)
            ->where('notifiable_id', $userId)
            ->whereNull('read_at')
            ->get();

        foreach ($candidates as $n) {
            $data = is_array($n->data) ? $n->data : [];
            if (($data['payable_type'] ?? null) === $payableType && ($data['payable_id'] ?? null) === $payableId) {
                $n->markAsRead();
            }
        }
    }

    private function findNotification(string $userId, string $dedupeKey): ?DatabaseNotification
    {
        // DB-agnostic: JSON-path where clauses differ per driver, so match in PHP
        // over the user's notifications.
        $candidates = DatabaseNotification::where('notifiable_type', User::class)
            ->where('notifiable_id', $userId)
            ->get();

        return $candidates->first(function (DatabaseNotification $n) use ($dedupeKey) {
            $data = is_array($n->data) ? $n->data : [];

            return ($data['dedupe_key'] ?? null) === $dedupeKey;
        });
    }

    // ─── Web helpers (auth context, for controllers/Inertia) ───

    /** @return array<int, array> */
    public function upcoming(?int $limit = 8): array
    {
        $items = $this->applyRules(auth()->id(), $this->dueForUser(auth()->id()));

        return $items->take($limit)->map->toArray()->all();
    }

    public function summary(): array
    {
        $items = $this->applyRules(auth()->id(), $this->dueForUser(auth()->id(), 30));
        $overdue = $items->filter->isOverdue();

        return [
            'overdue_count' => $overdue->count(),
            'due_today_count' => $items->filter(fn (DueItem $d) => ! $d->isOverdue() && $d->daysUntilDue() === 0)->count(),
            'next_7_days_count' => $items->filter(fn (DueItem $d) => ! $d->isOverdue() && $d->daysUntilDue() >= 0 && $d->daysUntilDue() <= 7)->count(),
            'total_due_30d' => round((float) $items->sum(fn (DueItem $d) => (float) ($d->amount ?? 0)), 2),
        ];
    }

    /** @return array<string, array> keyed by Y-m-d */
    public function calendar(string $month): array
    {
        $start = Carbon::parse($month)->startOfMonth();
        $end = $start->copy()->endOfMonth();
        $userId = auth()->id();

        $due = collect($this->adapters)
            ->flatMap(fn (string $adapter) => $adapter::dueBetween($userId, $start, $end));

        return $this->applyRules($userId, $due)
            ->groupBy(fn (DueItem $d) => $d->dueDate->toDateString())
            ->map(fn (Collection $g) => $g->map->toArray()->all())
            ->all();
    }

    public function notifications(int $limit = 50): Collection
    {
        return DatabaseNotification::where('notifiable_type', User::class)
            ->where('notifiable_id', auth()->id())
            ->orderBy('created_at', 'desc')
            ->limit($limit)
            ->get();
    }

    public function unreadNotificationsCount(): int
    {
        return (int) DatabaseNotification::where('notifiable_type', User::class)
            ->where('notifiable_id', auth()->id())
            ->whereNull('read_at')
            ->count();
    }

    public function rules(): Collection
    {
        $this->ensureDefaultRules(auth()->id());

        return ReminderRule::where('user_id', auth()->id())->orderBy('type')->get();
    }

    public function updateRule(ReminderRule $rule, array $data): ReminderRule
    {
        $rule->update($data);

        return $rule->fresh();
    }
}
