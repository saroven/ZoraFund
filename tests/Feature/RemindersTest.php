<?php

namespace Tests\Feature;

use App\Models\User;
use App\Modules\Debt\Models\Debt;
use App\Modules\Notification\Jobs\CalculateUserRemindersJob;
use App\Modules\Notification\Jobs\DispatchRemindersFanOutJob;
use App\Modules\Notification\Jobs\PruneNotificationsJob;
use App\Modules\Notification\Models\ReminderRule;
use App\Modules\Notification\Notifications\DueDateNotification;
use App\Modules\Notification\Notifications\ReminderDigestNotification;
use App\Modules\Notification\Services\ReminderService;
use App\Modules\Recurring\Models\RecurringTransaction;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Tests\TestCase;

class RemindersTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    private function createRecurring(array $attributes = []): RecurringTransaction
    {
        $userId = $attributes['user_id'] ?? $this->user->id;
        unset($attributes['user_id']);

        $item = new RecurringTransaction(array_merge([
            'type' => 'expense',
            'name' => 'Netflix',
            'amount' => 1500,
            'frequency' => 'monthly',
            'next_due_date' => now()->addDay()->toDateString(),
            'status' => 'active',
        ], $attributes));
        $item->user_id = $userId;
        $item->save();

        return $item;
    }

    public function test_due_adapter_respects_window_and_status(): void
    {
        $this->createRecurring(['name' => 'Due Soon']);
        $this->createRecurring(['name' => 'Paused', 'status' => 'paused']);
        $this->createRecurring(['name' => 'Far Future', 'next_due_date' => now()->addMonths(6)->toDateString()]);

        $service = app(ReminderService::class);
        $due = $service->dueForUser($this->user->id, 14);

        $this->assertCount(1, $due);
        $this->assertSame('Due Soon', $due->first()->title);
    }

    public function test_overdue_manual_bill_is_not_dropped_from_reminders(): void
    {
        // Manual (non-auto) bills keep a past next_due_date until settled —
        // they must still surface so applyRules() can keep them as overdue.
        $this->createRecurring([
            'name' => 'Overdue Rent',
            'next_due_date' => now()->subDays(5)->toDateString(),
            'auto_record' => false,
        ]);

        $service = app(ReminderService::class);
        $due = $service->dueForUser($this->user->id, 14)->where('type', 'bill_due');

        $this->assertCount(1, $due);
        $this->assertTrue($due->first()->isOverdue());

        $service->ensureDefaultRules($this->user->id);
        $kept = $service->applyRules($this->user->id, $due);
        $this->assertCount(1, $kept);

        $this->assertSame(1, $service->buildAndNotify($this->user->id));
    }

    public function test_per_bill_channels_override_the_rule(): void
    {
        // Inbox-only override: database row created, no digest mail.
        $this->createRecurring([
            'name' => 'Inbox Only',
            'next_due_date' => now()->addDay()->toDateString(),
            'channels' => ['database'],
        ]);

        $service = app(ReminderService::class);
        $this->assertSame(1, $service->buildAndNotify($this->user->id));
        $this->assertDatabaseCount('notifications', 1);
    }

    public function test_per_bill_mail_only_skips_the_inbox_row(): void
    {
        Notification::fake();

        $this->createRecurring([
            'name' => 'Mail Only',
            'next_due_date' => now()->addDay()->toDateString(),
            'channels' => ['mail'],
        ]);

        $service = app(ReminderService::class);
        $this->assertSame(0, $service->buildAndNotify($this->user->id));
        Notification::assertSentToTimes($this->user, ReminderDigestNotification::class, 1);
    }

    public function test_debt_due_adapter_surfaces_emi_and_ignores_paid_off(): void
    {
        Debt::create([
            'user_id' => $this->user->id,
            'name' => 'EMI Due Soon',
            'type' => 'personal_loan',
            'total_amount' => 100000,
            'current_balance' => 60000,
            'minimum_payment' => 5000,
            'next_payment_date' => now()->addDay()->toDateString(),
            'status' => 'active',
        ]);
        Debt::create([
            'user_id' => $this->user->id,
            'name' => 'Settled Loan',
            'type' => 'personal_loan',
            'total_amount' => 50000,
            'current_balance' => 0,
            'next_payment_date' => now()->addDay()->toDateString(),
            'status' => 'paid_off',
        ]);

        $service = app(ReminderService::class);
        $due = $service->dueForUser($this->user->id, 14)->where('type', 'debt_emi');

        $this->assertCount(1, $due);
        $this->assertSame('EMI Due Soon', $due->first()->title);
        $this->assertSame('/debts', $due->first()->actionUrl);
    }

    public function test_build_and_notify_is_idempotent(): void
    {
        $this->createRecurring(['next_due_date' => now()->addDay()->toDateString()]);

        $service = app(ReminderService::class);

        $this->assertSame(1, $service->buildAndNotify($this->user->id));
        // Second run: dedupe_key match → no new database notification.
        $this->assertSame(0, $service->buildAndNotify($this->user->id));
    }

    public function test_days_before_window_is_honored(): void
    {
        $this->createRecurring(['next_due_date' => now()->addDays(10)->toDateString()]);

        $service = app(ReminderService::class);
        $service->ensureDefaultRules($this->user->id);

        // Default bill_due window is [3,1,0] → 10 days out is excluded.
        $this->assertCount(0, $service->applyRules($this->user->id, $service->dueForUser($this->user->id, 14)));
        $this->assertSame(0, $service->buildAndNotify($this->user->id));
    }

    public function test_recurring_index_renders_action_required_surface(): void
    {
        $this->createRecurring(['name' => 'Netflix', 'next_due_date' => now()->addDay()->toDateString()]);

        $this->actingAs($this->user)
            ->get(route('recurring.index'))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Recurring/Index')
                ->has('recurringTransactions', 1)
                ->has('summary'));
    }

    public function test_profile_page_exposes_reminder_rules(): void
    {
        $this->actingAs($this->user)
            ->get(route('profile.edit'))
            ->assertStatus(200)
            ->assertInertia(fn ($page) => $page
                ->component('Profile/Edit')
                ->has('reminderRules'));
    }

    public function test_rule_update_is_scoped_to_owner(): void
    {
        $other = User::factory()->create();
        $service = app(ReminderService::class);
        $service->ensureDefaultRules($this->user->id);

        $rule = ReminderRule::withoutGlobalScopes()->where('user_id', $this->user->id)->firstOrFail();

        // Global user scope hides other users' rules → 404 (no existence leak).
        $this->actingAs($other)
            ->patch(route('reminders.rules.update', $rule), ['enabled' => false])
            ->assertStatus(404);

        $this->actingAs($this->user)
            ->patch(route('reminders.rules.update', $rule), ['enabled' => false, 'digest' => 'instant'])
            ->assertRedirect();

        $this->assertFalse($rule->fresh()->enabled);
    }

    public function test_rule_update_accepts_empty_arrays(): void
    {
        $service = app(ReminderService::class);
        $service->ensureDefaultRules($this->user->id);

        $rule = ReminderRule::withoutGlobalScopes()->where('user_id', $this->user->id)->firstOrFail();

        $this->actingAs($this->user)
            ->patch(route('reminders.rules.update', $rule), ['days_before' => [], 'channels' => []])
            ->assertRedirect();

        $fresh = $rule->fresh();
        $this->assertSame([], $fresh->days_before);
        $this->assertSame([], $fresh->channels);
    }

    public function test_bulk_rule_update_updates_all_user_rules(): void
    {
        $service = app(ReminderService::class);
        $service->ensureDefaultRules($this->user->id);

        $other = User::factory()->create();
        $service->ensureDefaultRules($other->id);

        $this->actingAs($this->user)
            ->patch(route('reminders.rules.bulk-update'), ['enabled' => false])
            ->assertRedirect();

        $userRules = ReminderRule::withoutGlobalScopes()->where('user_id', $this->user->id)->get();
        $otherRules = ReminderRule::withoutGlobalScopes()->where('user_id', $other->id)->get();

        $this->assertTrue($userRules->every(fn ($r) => $r->enabled === false));
        $this->assertTrue($otherRules->every(fn ($r) => $r->enabled === true));
    }

    public function test_build_and_notify_is_idempotent_even_after_read(): void
    {
        $this->createRecurring(['next_due_date' => now()->addDay()->toDateString()]);

        $service = app(ReminderService::class);
        $this->assertSame(1, $service->buildAndNotify($this->user->id));

        // Mark all notifications read
        $this->user->unreadNotifications()->update(['read_at' => now()]);

        // Second run: dedupe_key still matches -> no new notification dispatched.
        $this->assertSame(0, $service->buildAndNotify($this->user->id));
    }

    public function test_user_notification_controller_actions(): void
    {
        $this->createRecurring(['next_due_date' => now()->addDay()->toDateString()]);
        $service = app(ReminderService::class);
        $service->buildAndNotify($this->user->id);

        $notification = $this->user->unreadNotifications->first();
        $this->assertNotNull($notification);

        // Mark single as read
        $this->actingAs($this->user)
            ->patch(route('notifications.read', $notification->id))
            ->assertRedirect();

        $this->assertNotNull($notification->fresh()->read_at);

        // Mark all as read
        $this->actingAs($this->user)
            ->post(route('notifications.mark-all-read'))
            ->assertRedirect();

        // Destroy notification
        $this->actingAs($this->user)
            ->delete(route('notifications.destroy', $notification->id))
            ->assertRedirect();

        $this->assertDatabaseMissing('notifications', ['id' => $notification->id]);
    }

    public function test_digest_mail_is_sent_only_once_per_day(): void
    {
        // Notification::fake intercepts delivery, so inbox rows never persist
        // here — this test isolates the once-per-day digest guard only.
        // Inbox idempotency with real persistence is covered separately.
        Notification::fake();

        $this->createRecurring(['next_due_date' => now()->addDay()->toDateString()]);

        $service = app(ReminderService::class);
        $service->buildAndNotify($this->user->id);
        // Retry / overlapping run must not duplicate the digest.
        $service->buildAndNotify($this->user->id);

        Notification::assertSentToTimes($this->user, ReminderDigestNotification::class, 1);
    }

    public function test_fan_out_dispatches_one_job_per_user(): void
    {
        Bus::fake();

        $other = User::factory()->create();

        (new DispatchRemindersFanOutJob)->handle();

        Bus::assertDispatched(CalculateUserRemindersJob::class, 2);
        Bus::assertDispatched(
            CalculateUserRemindersJob::class,
            fn (CalculateUserRemindersJob $job) => $job->userId === $this->user->id
        );
        Bus::assertDispatched(
            CalculateUserRemindersJob::class,
            fn (CalculateUserRemindersJob $job) => $job->userId === $other->id
        );
    }

    public function test_prune_removes_only_aged_notifications(): void
    {
        $make = function (?string $readAt, string $createdAt): string {
            $id = (string) Str::uuid();
            DatabaseNotification::create([
                'id' => $id,
                'type' => DueDateNotification::class,
                'notifiable_type' => User::class,
                'notifiable_id' => $this->user->id,
                'data' => ['dedupe_key' => "k-{$id}"],
                'read_at' => $readAt,
                'created_at' => $createdAt,
                'updated_at' => $createdAt,
            ]);

            return $id;
        };

        $oldRead = $make(now()->subDays(40)->toDateTimeString(), now()->subDays(40)->toDateTimeString());
        $ancientUnread = $make(null, now()->subDays(100)->toDateTimeString());
        $recentRead = $make(now()->subDay()->toDateTimeString(), now()->subDay()->toDateTimeString());
        $recentUnread = $make(null, now()->toDateTimeString());

        (new PruneNotificationsJob)->handle();

        $this->assertDatabaseMissing('notifications', ['id' => $oldRead]);
        $this->assertDatabaseMissing('notifications', ['id' => $ancientUnread]);
        $this->assertDatabaseHas('notifications', ['id' => $recentRead]);
        $this->assertDatabaseHas('notifications', ['id' => $recentUnread]);
    }
}
