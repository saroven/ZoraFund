<?php

namespace App\Modules\Notification\Services;

use App\Models\User;
use App\Modules\Notification\Adapters\DebtDueAdapter;
use App\Modules\Notification\Adapters\LendingDueAdapter;
use App\Modules\Notification\Adapters\RecurringDueAdapter;
use App\Modules\Notification\Channels\FcmChannel;
use App\Modules\Notification\Models\ReminderRule;
use App\Modules\Notification\Notifications\DueDateNotification;
use App\Modules\Notification\Notifications\ReminderDigestNotification;
use App\Modules\Notification\Support\DueItem;
use Carbon\Carbon;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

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
        DebtDueAdapter::class,
        LendingDueAdapter::class,
        // Future: GoalDueAdapter::class, InvestmentDueAdapter::class
    ];

    public const DEFAULTS = [
        'bill_due' => ['days_before' => [3, 1, 0], 'channels' => ['database', 'mail', 'fcm'], 'digest' => 'daily'],
        'debt_emi' => ['days_before' => [3, 1, 0], 'channels' => ['database', 'mail', 'fcm'], 'digest' => 'daily'],
        'lending_due' => ['days_before' => [3, 1, 0], 'channels' => ['database', 'mail', 'fcm'], 'digest' => 'daily'],
        'goal_deadline' => ['days_before' => [7, 3, 1], 'channels' => ['database', 'fcm'], 'digest' => 'daily'],
        'investment_maturity' => ['days_before' => [7, 3, 1], 'channels' => ['database', 'mail', 'fcm'], 'digest' => 'daily'],
    ];

    // ─── Queue-safe core (explicit user id, no auth()) ──────────

    public function ensureDefaultRules(string $userId): void
    {
        $existingTypes = ReminderRule::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->pluck('type')
            ->all();

        foreach (self::DEFAULTS as $type => $defaults) {
            if (in_array($type, $existingTypes, true)) {
                continue;
            }

            try {
                ReminderRule::withoutGlobalScopes()->create([
                    'user_id' => $userId,
                    'type' => $type,
                    'enabled' => true,
                    'days_before' => $defaults['days_before'],
                    'channels' => $defaults['channels'],
                    'digest' => $defaults['digest'],
                ]);
            } catch (UniqueConstraintViolationException) {
                // Concurrent seed won the race — desired end state already holds.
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
     * Read-only: rules are seeded at registration (SeedReminderRules) and
     * backfilled on the job path — never created as a page-view side effect.
     *
     * @param  Collection<int, DueItem>  $due
     * @return Collection<int, DueItem>
     */
    public function applyRules(string $userId, Collection $due): Collection
    {
        $rules = $this->enabledRules($userId);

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

    /** @return Collection<string, ReminderRule> keyed by type */
    private function enabledRules(string $userId): Collection
    {
        return ReminderRule::withoutGlobalScopes()
            ->where('user_id', $userId)->enabled()->get()->keyBy('type');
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

        $rules = $this->enabledRules($userId);

        // Fetch window derives from the user's own rules — a widened
        // days_before must widen the fetch, or those items never surface.
        $window = (int) $rules->flatMap(fn (ReminderRule $rule) => $rule->days_before ?? [7])->max();
        $due = $this->applyRules($userId, $this->dueForUser($userId, max($window, 1)));

        $created = 0;
        $digestItems = collect();

        foreach ($due as $item) {
            $rule = $rules->get($item->type);
            if (! $rule) {
                continue;
            }

            // Per-payable delivery override wins; NULL inherits the rule.
            $channels = $item->channels ?? $rule->channels ?? ['database'];

            if (in_array('database', $channels, true)) {
                $existing = $this->findNotification($userId, $item->dedupeKey());
                if (! $existing) {
                    $user->notify(new DueDateNotification($item, ['database']));
                    $created++;
                }
            }

            if (in_array('mail', $channels, true)) {
                if (($rule->digest ?? 'daily') === 'instant') {
                    $user->notify(new DueDateNotification($item, ['mail']));
                } else {
                    $digestItems->push($item);
                }
            }

            if (in_array('fcm', $channels, true) || in_array('push', $channels, true)) {
                $user->notify(new DueDateNotification($item, [FcmChannel::class]));
            }
        }

        if ($digestItems->isNotEmpty()) {
            // Digest travels by mail only, so no database row exists to dedupe
            // against — guard with an atomic once-per-day cache flag instead.
            // Cache::add sets only when absent: concurrent/retried runs collapse
            // to a single mail instead of duplicates.
            $cacheKey = "reminder_digest:{$userId}:".Carbon::today()->toDateString();

            if (Cache::add($cacheKey, true, now()->endOfDay())) {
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
        // DB-agnostic: JSON-path where clauses differ per driver, so match in PHP.
        // Bounded to recent rows — inbox rows older than the prune horizon can
        // never collide with a freshly computed due date.
        $candidates = DatabaseNotification::where('notifiable_type', User::class)
            ->where('notifiable_id', $userId)
            ->where('created_at', '>', now()->subDays(60))
            ->get();

        return $candidates->first(function (DatabaseNotification $n) use ($dedupeKey) {
            $data = is_array($n->data) ? $n->data : [];

            return ($data['dedupe_key'] ?? null) === $dedupeKey;
        });
    }

    // ─── Web helpers (auth context, for controllers/Inertia) ───

    /** @return array<int, array> */
    public function upcoming(int $limit = 8): array
    {
        $items = $this->applyRules(auth()->id(), $this->dueForUser(auth()->id()));

        return $items->take($limit)->map->toArray()->all();
    }

    public function rules(): Collection
    {
        return ReminderRule::where('user_id', auth()->id())->orderBy('type')->get();
    }

    public function updateRule(ReminderRule $rule, array $data): ReminderRule
    {
        $rule->update($data);

        return $rule->fresh();
    }

    public function bulkUpdateUserRules(string|int $userId, bool $enabled): void
    {
        ReminderRule::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->update(['enabled' => $enabled]);
    }
}
