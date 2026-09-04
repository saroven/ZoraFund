<?php

namespace App\Modules\Transaction\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Services\TransactionService;
use App\Modules\Transaction\Services\CsvImportService;
use App\Modules\Transaction\Services\RecurringRuleService;
use App\Modules\Transaction\Requests\StoreTransactionRequest;
use App\Modules\Transaction\Requests\UpdateTransactionRequest;
use App\Modules\Account\Models\Account;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
    public function __construct(
        private TransactionService $transactionService,
        private CsvImportService $csvImportService,
        private RecurringRuleService $recurringRuleService
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->only([
            'type', 'account_id', 'category_id',
            'date_from', 'date_to', 'search',
            'min_amount', 'max_amount',
        ]);

        return Inertia::render('Transactions/Index', [
            'transactions' => $this->transactionService->getPaginated(20, $filters),
            'accounts' => Account::active()->get(['id', 'name', 'type']),
            'categories' => Category::userCategories(auth()->id())->get(['id', 'name', 'type', 'color', 'icon']),
            'recurringRules' => $this->recurringRuleService->getAllForUser(auth()->id()),
            'filters' => $filters,
        ]);
    }

    public function create(): RedirectResponse
    {
        return redirect()->route('transactions.index', ['action' => 'create']);
    }

    public function store(StoreTransactionRequest $request): RedirectResponse
    {
        $this->transactionService->create($request->validated());

        return redirect()->back()
            ->with('success', 'Transaction recorded successfully.');
    }

    public function show(Transaction $transaction): RedirectResponse
    {
        return redirect()->route('transactions.index', ['search' => $transaction->description ?? $transaction->reference]);
    }

    public function edit(Transaction $transaction): RedirectResponse
    {
        return redirect()->route('transactions.index', ['edit' => $transaction->id]);
    }

    public function update(UpdateTransactionRequest $request, Transaction $transaction): RedirectResponse
    {
        Gate::authorize('update', $transaction);

        $this->transactionService->update($transaction, $request->validated());

        return redirect()->back()
            ->with('success', 'Transaction updated successfully.');
    }

    public function destroy(Transaction $transaction): RedirectResponse
    {
        Gate::authorize('delete', $transaction);

        $this->transactionService->delete($transaction);

        return redirect()->back()
            ->with('success', 'Transaction deleted successfully.');
    }

    public function storeCategory(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'type' => ['required', 'in:credit,debit'],
            'color' => ['nullable', 'string', 'max:50'],
            'icon' => ['nullable', 'string', 'max:50'],
        ]);

        // Owner comes from the BelongsToUser trait (web context only).
        Category::create($validated);

        return back()->with('success', 'Category created successfully.');
    }

    public function destroyCategory(Category $category): RedirectResponse
    {
        if ($category->user_id === auth()->id()) {
            $category->delete();
            return back()->with('success', 'Category deleted successfully.');
        }

        return back()->with('error', 'Unauthorized category deletion.');
    }

    public function import(Request $request): RedirectResponse
    {
        $request->validate([
            'csv_file' => ['required', 'file', 'mimes:csv,txt', 'max:5120'],
            'account_id' => ['required', Rule::exists('accounts', 'id')->where('user_id', auth()->id())],
        ]);

        $result = $this->csvImportService->validateAndImport(
            $request->file('csv_file'),
            $request->account_id
        );

        if (!$result['success']) {
            return redirect()->back()->withErrors(['csv_file' => $result['message']]);
        }

        return redirect()->back()->with('success', $result['message']);
    }

    public function sampleCsv()
    {
        return $this->csvImportService->generateSampleCsv();
    }

    public function export(Request $request)
    {
        $transactions = Transaction::with(['account', 'toAccount', 'category'])
            ->orderBy('transaction_date', 'desc')
            ->get();

        $headers = [
            'Content-Type' => 'text/csv',
            'Content-Disposition' => 'attachment; filename="pwms_transactions_' . date('Y-m-d') . '.csv"',
        ];

        $callback = function () use ($transactions) {
            $file = fopen('php://output', 'w');
            fputcsv($file, ['ID', 'Date', 'Type', 'Account', 'Destination Account', 'Category', 'Payee', 'Description', 'Amount (BDT)', 'Reference']);

            foreach ($transactions as $tx) {
                fputcsv($file, [
                    $tx->id,
                    $tx->transaction_date,
                    $tx->type,
                    $tx->account->name ?? '',
                    $tx->toAccount->name ?? '',
                    $tx->category->name ?? 'Uncategorized',
                    $tx->payee ?? '',
                    $tx->description ?? '',
                    $tx->amount,
                    $tx->reference ?? '',
                ]);
            }
            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
