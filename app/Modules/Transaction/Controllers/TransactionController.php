<?php

namespace App\Modules\Transaction\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Services\TransactionService;
use App\Modules\Transaction\Requests\StoreTransactionRequest;
use App\Modules\Transaction\Requests\UpdateTransactionRequest;
use App\Modules\Account\Models\Account;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TransactionController extends Controller
{
    public function __construct(
        private TransactionService $transactionService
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
            'filters' => $filters,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('Transactions/Create', [
            'accounts' => Account::active()->get(['id', 'name', 'type', 'balance']),
            'categories' => Category::userCategories(auth()->id())->get(['id', 'name', 'type', 'color', 'icon']),
        ]);
    }

    public function store(StoreTransactionRequest $request): RedirectResponse
    {
        $this->transactionService->create($request->validated());

        return redirect()->route('transactions.index')
            ->with('success', 'Transaction recorded successfully.');
    }

    public function show(Transaction $transaction): Response
    {
        return Inertia::render('Transactions/Show', [
            'transaction' => $transaction->load(['account', 'category']),
        ]);
    }

    public function edit(Transaction $transaction): Response
    {
        return Inertia::render('Transactions/Edit', [
            'transaction' => $transaction,
            'accounts' => Account::active()->get(['id', 'name', 'type', 'balance']),
            'categories' => Category::userCategories(auth()->id())->get(['id', 'name', 'type', 'color', 'icon']),
        ]);
    }

    public function update(UpdateTransactionRequest $request, Transaction $transaction): RedirectResponse
    {
        $this->transactionService->update($transaction, $request->validated());

        return redirect()->route('transactions.index')
            ->with('success', 'Transaction updated successfully.');
    }

    public function destroy(Transaction $transaction): RedirectResponse
    {
        $this->transactionService->delete($transaction);

        return redirect()->route('transactions.index')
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

        $validated['user_id'] = auth()->id();
        Category::create($validated);

        return back()->with('success', 'Category created successfully.');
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
