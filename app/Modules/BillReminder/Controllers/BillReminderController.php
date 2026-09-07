<?php

namespace App\Modules\BillReminder\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\BillReminder\Models\BillReminder;
use App\Modules\BillReminder\Services\BillReminderService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class BillReminderController extends Controller
{
    public function __construct(
        private BillReminderService $reminderService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Reminders/Index', [
            'reminders' => $this->reminderService->getAll(),
            'summary'   => $this->reminderService->getSummary(),
        ]);
    }

    public function calendar(Request $request): Response
    {
        $month = $request->input('month', now()->format('Y-m'));

        return Inertia::render('Reminders/Calendar', [
            'reminders' => $this->reminderService->getCalendarData($month),
            'month'     => $month,
            'summary'   => $this->reminderService->getSummary(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', BillReminder::class);

        $validated = $request->validate([
            'title'         => ['required', 'string', 'max:255'],
            'description'   => ['nullable', 'string', 'max:1000'],
            'amount'        => ['nullable', 'numeric', 'min:0.01'],
            'due_date'      => ['required', 'date'],
            'frequency'     => ['required', 'in:one-time,daily,weekly,fortnightly,monthly,quarterly,yearly'],
            'reminder_days' => ['nullable', 'integer', 'min:0', 'max:30'],
        ]);

        $this->reminderService->create($validated);

        return redirect()->back()->with('success', 'Bill reminder created successfully.');
    }

    public function update(Request $request, BillReminder $reminder): RedirectResponse
    {
        Gate::authorize('update', $reminder);

        $validated = $request->validate([
            'title'         => ['sometimes', 'required', 'string', 'max:255'],
            'description'   => ['nullable', 'string', 'max:1000'],
            'amount'        => ['sometimes', 'numeric', 'min:0.01'],
            'due_date'      => ['sometimes', 'date'],
            'frequency'     => ['sometimes', 'in:one-time,daily,weekly,fortnightly,monthly,quarterly,yearly'],
            'reminder_days' => ['nullable', 'integer', 'min:0', 'max:30'],
            'is_active'     => ['sometimes', 'boolean'],
        ]);

        $this->reminderService->update($reminder, $validated);

        return redirect()->back()->with('success', 'Bill reminder updated successfully.');
    }

    public function destroy(BillReminder $reminder): RedirectResponse
    {
        Gate::authorize('delete', $reminder);

        $this->reminderService->delete($reminder);

        return redirect()->back()->with('success', 'Bill reminder deleted successfully.');
    }

    public function markAsRead(BillReminder $reminder): RedirectResponse
    {
        Gate::authorize('update', $reminder);

        $this->reminderService->markAsRead($reminder);

        return redirect()->back()->with('success', 'Reminder marked as read.');
    }

    public function markAllAsRead(): RedirectResponse
    {
        $this->reminderService->markAllAsRead();

        return redirect()->back()->with('success', 'All reminders marked as read.');
    }

    public function syncRecurring(): RedirectResponse
    {
        $created = $this->reminderService->syncFromRecurring();

        return redirect()->back()->with('success', "Synced {$created} new reminders from recurring schedules.");
    }
}
