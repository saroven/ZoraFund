<?php

namespace App\Modules\Subscriptions\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Subscriptions\Models\Subscription;
use App\Modules\Subscriptions\Services\SubscriptionService;
use App\Modules\Transaction\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SubscriptionController extends Controller
{
    public function __construct(
        private SubscriptionService $subscriptionService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Subscriptions/Index', [
            'subscriptions' => $this->subscriptionService->getAll(),
            'summary'       => $this->subscriptionService->getSummary(),
            'accounts'      => Account::where('user_id', auth()->id())->active()->select('id', 'name', 'type', 'balance')->get(),
            'categories'       => Category::userCategories(auth()->id())->get(['id', 'name', 'type', 'color', 'is_system']),
            'customCategories' => Category::custom(auth()->id())->get(['id', 'name', 'type', 'color']),
        ]);
    }

    /**
     * Categories table entries usable by this user: owned or system, any type
     * (subscriptions page manages all category types like Transactions).
     */
    private function categoryRule(): array
    {
        return [
            'nullable',
            Rule::exists('categories', 'id')->where(function ($q) {
                $q->where('user_id', auth()->id())->orWhere('is_system', true);
            }),
        ];
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name'          => ['required', 'string', 'max:255'],
            'description'   => ['nullable', 'string', 'max:1000'],
            'amount'        => ['required', 'numeric', 'min:0.01'],
            'category_id'   => $this->categoryRule(),
            'frequency'     => ['required', 'in:daily,weekly,fortnightly,monthly,quarterly,yearly'],
            'billing_day'   => ['nullable', 'integer', 'min:1', 'max:31'],
            'next_due_date' => ['required', 'date'],
            'reminder_days' => ['nullable', 'integer', 'min:0', 'max:30'],
            'auto_record'   => ['nullable', 'boolean'],
            'account_id'    => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ]);

        $this->subscriptionService->create($validated);

        return redirect()->back()
            ->with('success', 'Subscription added successfully.');
    }

    public function update(Request $request, Subscription $subscription): RedirectResponse
    {
        abort_if($subscription->user_id !== auth()->id(), 403);

        $validated = $request->validate([
            'name'          => ['sometimes', 'required', 'string', 'max:255'],
            'description'   => ['nullable', 'string', 'max:1000'],
            'amount'        => ['sometimes', 'numeric', 'min:0.01'],
            'category_id'   => $this->categoryRule(),
            'frequency'     => ['sometimes', 'in:daily,weekly,fortnightly,monthly,quarterly,yearly'],
            'billing_day'   => ['nullable', 'integer', 'min:1', 'max:31'],
            'next_due_date' => ['sometimes', 'date'],
            'status'        => ['nullable', 'in:active,paused,cancelled'],
            'reminder_days' => ['nullable', 'integer', 'min:0', 'max:30'],
            'auto_record'   => ['nullable', 'boolean'],
            'account_id'    => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ]);

        $this->subscriptionService->update($subscription, $validated);

        return redirect()->back()
            ->with('success', 'Subscription updated successfully.');
    }

    public function destroy(Subscription $subscription): RedirectResponse
    {
        abort_if($subscription->user_id !== auth()->id(), 403);

        $this->subscriptionService->delete($subscription);

        return redirect()->back()
            ->with('success', 'Subscription removed successfully.');
    }

    public function markPaid(Request $request, Subscription $subscription): RedirectResponse
    {
        abort_if($subscription->user_id !== auth()->id(), 403);

        $validated = $request->validate([
            'paid_date'          => ['nullable', 'date'],
            'account_id'         => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'record_transaction' => ['nullable', 'boolean'],
        ]);

        $this->subscriptionService->markPaid($subscription, $validated);

        return redirect()->back()
            ->with('success', "{$subscription->name} marked as paid. Next due date updated.");
    }

    public function toggleStatus(Subscription $subscription): RedirectResponse
    {
        abort_if($subscription->user_id !== auth()->id(), 403);

        $this->subscriptionService->toggleStatus($subscription);
        $action = $subscription->status === 'active' ? 'paused' : 'resumed';

        return redirect()->back()
            ->with('success', "{$subscription->name} {$action} successfully.");
    }
}
