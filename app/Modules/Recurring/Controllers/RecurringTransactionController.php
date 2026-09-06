<?php

namespace App\Modules\Recurring\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Recurring\Models\RecurringTransaction;
use App\Modules\Recurring\Services\RecurringTransactionService;
use App\Modules\Transaction\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use App\Modules\Transaction\Models\Transaction;

class RecurringTransactionController extends Controller
{
    public function __construct(
        private RecurringTransactionService $recurringTransactionService
    ) {}

    public function index(): Response
    {
        return Inertia::render('Recurring/Index', [
            'recurringTransactions' => $this->recurringTransactionService->getAll(),
            'summary'               => $this->recurringTransactionService->getSummary(),
            'accounts'              => Account::where('user_id', auth()->id())->active()->select('id', 'name', 'type', 'balance')->get(),
            'categories'            => Category::userCategories(auth()->id())->get(['id', 'name', 'type', 'color', 'is_system']),
            'customCategories'      => Category::custom(auth()->id())->get(['id', 'name', 'type', 'color']),
        ]);
    }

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
        Gate::authorize('create', RecurringTransaction::class);

        $validated = $request->validate([
            'type'             => ['required', 'in:expense,income,transfer'],
            'name'             => ['required', 'string', 'max:255'],
            'description'      => ['nullable', 'string', 'max:1000'],
            'amount'           => ['required', 'numeric', 'min:0.01'],
            'category_id'      => $this->categoryRule(),
            'frequency'        => ['required', 'in:daily,weekly,fortnightly,monthly,quarterly,yearly'],
            'billing_day'      => ['nullable', 'integer', 'min:1', 'max:31'],
            'next_due_date'    => ['required', 'date'],
            'end_date'         => ['nullable', 'date', 'after_or_equal:next_due_date'],
            'total_cycles'     => ['nullable', 'integer', 'min:1'],
            'reminder_days'    => ['nullable', 'integer', 'min:0', 'max:30'],
            'auto_record'      => ['nullable', 'boolean'],
            'account_id'       => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'to_account_id'    => [
                'nullable',
                Rule::requiredIf($request->input('type') === 'transfer' && $request->boolean('auto_record')),
                'different:account_id',
                Rule::exists('accounts', 'id')->where('user_id', auth()->id()),
            ],
        ]);

        $this->recurringTransactionService->create($validated);

        return redirect()->back()
            ->with('success', 'Recurring schedule created successfully.');
    }

    public function update(Request $request, RecurringTransaction $recurring): RedirectResponse
    {
        Gate::authorize('update', $recurring);

        $validated = $request->validate([
            'type'             => ['sometimes', 'in:expense,income,transfer'],
            'name'             => ['sometimes', 'required', 'string', 'max:255'],
            'description'      => ['nullable', 'string', 'max:1000'],
            'amount'           => ['sometimes', 'numeric', 'min:0.01'],
            'category_id'      => $this->categoryRule(),
            'frequency'        => ['sometimes', 'in:daily,weekly,fortnightly,monthly,quarterly,yearly'],
            'billing_day'      => ['nullable', 'integer', 'min:1', 'max:31'],
            'next_due_date'    => ['sometimes', 'date'],
            'end_date'         => ['nullable', 'date'],
            'total_cycles'     => ['nullable', 'integer', 'min:1'],
            'status'           => ['nullable', 'in:active,paused,completed,cancelled'],
            'reminder_days'    => ['nullable', 'integer', 'min:0', 'max:30'],
            'auto_record'      => ['nullable', 'boolean'],
            'account_id'       => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'to_account_id'    => [
                'nullable',
                'different:account_id',
                Rule::exists('accounts', 'id')->where('user_id', auth()->id()),
            ],
        ]);

        $this->recurringTransactionService->update($recurring, $validated);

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

    public function settle(Request $request, RecurringTransaction $recurring): RedirectResponse
    {
        Gate::authorize('update', $recurring);

        $validated = $request->validate([
            'settle_date'        => ['nullable', 'date'],
            'account_id'         => ['nullable', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'to_account_id'      => ['nullable', 'different:account_id', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
            'record_transaction' => ['nullable', 'boolean'],
        ]);

        $this->recurringTransactionService->settle($recurring, $validated);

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
                  ->orWhere('reference', 'like', 'REC-' . substr($recurring->id, 0, 8) . '-%');
            })
            ->with(['account:id,name,type', 'toAccount:id,name,type', 'category:id,name,color'])
            ->orderBy('transaction_date', 'desc')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'schedule' => [
                'id'               => $recurring->id,
                'name'             => $recurring->name,
                'type'             => $recurring->type,
                'amount'           => (float) $recurring->amount,
                'frequency'        => $recurring->frequency,
                'cycles_completed' => $recurring->cycles_completed,
                'total_cycles'     => $recurring->total_cycles,
                'last_paid_date'   => $recurring->last_paid_date?->toDateString(),
                'next_due_date'    => $recurring->next_due_date?->toDateString(),
                'status'           => $recurring->status,
            ],
            'transactions' => $transactions,
        ]);
    }
}
