<?php

namespace App\Modules\Recurring\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Requests\SettleRecurringTransactionRequest;
use App\Modules\Recurring\Requests\StoreRecurringTransactionRequest;
use App\Modules\Recurring\Requests\UpdateRecurringTransactionRequest;
use App\Modules\Recurring\Services\RecurringTransactionService;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class RecurringTransactionController extends Controller
{
    public function __construct(
        private RecurringTransactionService $recurringTransactionService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Recurring/Index', [
            'recurringTransactions' => $this->recurringTransactionService->getAll(),
            'summary' => $this->recurringTransactionService->getSummary(),
            'audit' => $this->recurringTransactionService->getAudit(),
            'accounts' => Account::where('user_id', auth()->id())->active()->select('id', 'name', 'type', 'balance')->get(),
            'categories' => Category::userCategories(auth()->id())->get(['id', 'name', 'type', 'color', 'is_system']),
            'customCategories' => Category::custom(auth()->id())->get(['id', 'name', 'type', 'color']),
        ]);
    }

    public function store(StoreRecurringTransactionRequest $request): RedirectResponse
    {
        Gate::authorize('create', RecurringTransaction::class);

        $user = $request->user();
        $limit = $user->getEntitlementLimit('max_recurring', 5);

        if ($limit !== -1 && RecurringTransaction::where('user_id', $user->id)->where('status', 'active')->count() >= $limit) {
            $planName = $user->currentPlan()?->name ?? 'Free';

            return redirect()->back()
                ->with('error', "Your current plan ({$planName}) is limited to {$limit} active recurring schedules. Please upgrade your subscription for unlimited recurring schedules.");
        }

        $this->recurringTransactionService->create($request->validated());

        return redirect()->back()
            ->with('success', 'Recurring schedule created successfully.');
    }

    public function update(UpdateRecurringTransactionRequest $request, RecurringTransaction $recurring): RedirectResponse
    {
        Gate::authorize('update', $recurring);

        $this->recurringTransactionService->update($recurring, $request->validated());

        return redirect()->back()
            ->with('success', 'Recurring schedule updated successfully.');
    }

    public function destroy(RecurringTransaction $recurring): RedirectResponse
    {
        Gate::authorize('delete', $recurring);

        $this->recurringTransactionService->delete($recurring);

        return redirect()->back()
            ->with('success', 'Recurring schedule removed successfully.');
    }

    public function settle(SettleRecurringTransactionRequest $request, RecurringTransaction $recurring): RedirectResponse
    {
        Gate::authorize('update', $recurring);

        $this->recurringTransactionService->settle($recurring, $request->validated());

        return redirect()->back()
            ->with('success', "{$recurring->name} settled successfully. Next due date updated.");
    }

    public function toggleStatus(RecurringTransaction $recurring): RedirectResponse
    {
        Gate::authorize('update', $recurring);

        $this->recurringTransactionService->toggleStatus($recurring);
        $action = $recurring->status === 'active' ? 'paused' : 'resumed';

        return redirect()->back()
            ->with('success', "{$recurring->name} {$action} successfully.");
    }

    public function history(RecurringTransaction $recurring): JsonResponse
    {
        Gate::authorize('view', $recurring);

        $transactions = Transaction::where('user_id', auth()->id())
            ->where(function ($q) use ($recurring) {
                $q->whereJsonContains('metadata->recurring_transaction_id', $recurring->id)
                    ->orWhere('reference', 'like', "REC-{$recurring->id}-%");
            })
            ->with(['account:id,name,type', 'toAccount:id,name,type', 'category:id,name,color'])
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'schedule' => [
                'id' => $recurring->id,
                'name' => $recurring->name,
                'type' => $recurring->type,
                'amount' => (float) $recurring->amount,
                'frequency' => $recurring->frequency,
                'cycles_completed' => $recurring->cycles_completed,
                'total_cycles' => $recurring->total_cycles,
                'last_paid_date' => $recurring->last_paid_date?->toDateString(),
                'next_due_date' => $recurring->next_due_date?->toDateString(),
                'status' => $recurring->status,
            ],
            'transactions' => $transactions,
        ]);
    }

    /**
     * Batch pause all stale subscription schedules.
     */
    public function pauseStale(): RedirectResponse
    {
        $count = $this->recurringTransactionService->pauseStale();

        return back()->with('success', "Successfully paused {$count} stale subscription(s).");
    }
}
