<?php

namespace App\Modules\Notification\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Notification\Models\ReminderRule;
use App\Modules\Notification\Requests\UpdateReminderRuleRequest;
use App\Modules\Notification\Services\ReminderService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ReminderController extends Controller
{
    public function __construct(private ReminderService $reminders) {}

    public function updateRule(UpdateReminderRuleRequest $request, ReminderRule $rule): RedirectResponse
    {
        $this->reminders->updateRule($rule, $request->validated());

        return redirect()->back()->with('success', 'Reminder preferences updated.');
    }

    public function bulkUpdateRules(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
        ]);

        $this->reminders->bulkUpdateUserRules(auth()->id(), $validated['enabled']);

        return redirect()->back()->with('success', 'All reminder preferences updated.');
    }
}
