<?php

namespace App\Modules\Transaction\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Transaction\Models\RecurringRule;
use App\Modules\Transaction\Services\RecurringRuleService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RecurringRuleController extends Controller
{
    public function __construct(
        private RecurringRuleService $ruleService
    ) {}

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'account_id' => ['required', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'to_account_id' => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'category_id' => ['nullable', Rule::exists('categories', 'id')->where('user_id', auth()->id())],
            'type' => ['required', 'in:credit,debit,transfer'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'title' => ['required', 'string', 'max:255'],
            'payee' => ['nullable', 'string', 'max:255'],
            'frequency' => ['required', 'in:daily,weekly,monthly,yearly'],
            'status' => ['required', 'in:active,paused'],
            'start_date' => ['required', 'date'],
        ]);

        $this->ruleService->create($validated);

        return redirect()->back()
            ->with('success', 'Recurring schedule rule created successfully.');
    }

    public function update(Request $request, RecurringRule $recurringRule): RedirectResponse
    {
        abort_if($recurringRule->user_id !== auth()->id(), 403);

        $validated = $request->validate([
            'account_id' => ['required', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'to_account_id' => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'category_id' => ['nullable', Rule::exists('categories', 'id')->where('user_id', auth()->id())],
            'type' => ['required', 'in:credit,debit,transfer'],
            'amount' => ['required', 'numeric', 'min:0.01'],
            'title' => ['required', 'string', 'max:255'],
            'payee' => ['nullable', 'string', 'max:255'],
            'frequency' => ['required', 'in:daily,weekly,monthly,yearly'],
            'status' => ['required', 'in:active,paused'],
            'start_date' => ['required', 'date'],
        ]);

        $this->ruleService->update($recurringRule, $validated);

        return redirect()->back()
            ->with('success', 'Recurring schedule rule updated successfully.');
    }

    public function toggle(RecurringRule $recurringRule): RedirectResponse
    {
        abort_if($recurringRule->user_id !== auth()->id(), 403);

        $updated = $this->ruleService->togglePause($recurringRule);
        $statusText = $updated->status === 'active' ? 'resumed' : 'paused';

        return redirect()->back()
            ->with('success', "Recurring schedule rule {$statusText}.");
    }

    public function postNow(RecurringRule $recurringRule): RedirectResponse
    {
        abort_if($recurringRule->user_id !== auth()->id(), 403);

        $this->ruleService->postNow($recurringRule);

        return redirect()->back()
            ->with('success', 'Transaction posted successfully from recurring schedule.');
    }

    public function destroy(RecurringRule $recurringRule): RedirectResponse
    {
        abort_if($recurringRule->user_id !== auth()->id(), 403);

        $this->ruleService->delete($recurringRule);

        return redirect()->back()
            ->with('success', 'Recurring schedule rule deleted.');
    }
}
