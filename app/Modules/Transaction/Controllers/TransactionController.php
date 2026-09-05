<?php

namespace App\Modules\Transaction\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Services\TransactionService;
use App\Modules\Transaction\Services\CsvImportService;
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
        private CsvImportService $csvImportService
    ) {}

    public function index(Request $request): Response
    {
        $filters = $request->only([
            'type', 'account_id', 'category_id',
            'date_from', 'date_to', 'search',
            'min_amount', 'max_amount', 'is_recurring',
        ]);

        return Inertia::render('Transactions/Index', [
            'transactions' => $this->transactionService->getPaginated(20, $filters),
            'accounts' => Account::active()->get(['id', 'name', 'type']),
            'categories' => Category::userCategories(auth()->id())->get(['id', 'name', 'type', 'color', 'is_system']),
            'customCategories' => Category::custom(auth()->id())->get(['id', 'name', 'type', 'color']),
            'summary' => $this->transactionService->getTransactionSummary($filters),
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
            'type' => ['required', 'in:credit,debit,income,expense,transfer'],
            'color' => ['nullable', 'string', 'max:50'],
        ]);

        // Normalize credit -> income, debit -> expense, transfer -> transfer to match the DB enum
        $typeMap = [
            'credit'   => 'income',
            'income'   => 'income',
            'debit'    => 'expense',
            'expense'  => 'expense',
            'transfer' => 'transfer',
        ];
        $validated['type'] = $typeMap[$validated['type']] ?? 'expense';

        // Owner comes from the BelongsToUser trait (web context only).
        Category::create($validated);

        return back()->with('success', 'Category created successfully.');
    }

    public function destroyCategory(string $category): RedirectResponse
    {
        $cat = Category::withoutGlobalScopes()->find($category);

        if (! $cat) {
            return back()->with('error', 'Category not found.');
        }

        if ($cat->is_system) {
            return back()->with('error', 'Default system categories cannot be deleted.');
        }

        if ($cat->user_id !== auth()->id()) {
            return back()->with('error', 'Unauthorized category deletion.');
        }

        $cat->delete();

        return back()->with('success', 'Category deleted successfully.');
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
        $maxRecords = (int) $request->get('limit', 10000);
        $maxRecords = max(1, min(10000, $maxRecords));

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="zorafund_transactions_' . date('Y-m-d') . '.csv"',
        ];

        $callback = function () use ($maxRecords) {
            $file = fopen('php://output', 'w');

            // Prepend UTF-8 BOM so Excel on Windows properly recognizes encoding
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($file, ['ID', 'Date', 'Type', 'Account', 'Destination Account', 'Category', 'Payee', 'Description', 'Amount (BDT)', 'Reference']);

            // chunk() resets any take()/limit(), so enforce the cap with a counter.
            $exported = 0;
            Transaction::where('user_id', auth()->id())
                ->with(['account', 'toAccount', 'category'])
                ->orderBy('transaction_date', 'desc')
                ->orderBy('id')
                ->chunkById(250, function ($transactions) use ($file, $maxRecords, &$exported) {
                    foreach ($transactions as $tx) {
                        if ($exported >= $maxRecords) {
                            return false;
                        }
                        $formattedDate = $tx->transaction_date
                            ? \Illuminate\Support\Carbon::parse($tx->transaction_date)->toDateString()
                            : '';

                        fputcsv($file, [
                            $tx->id,
                            $formattedDate,
                            $tx->type,
                            $tx->account->name ?? '',
                            $tx->toAccount->name ?? '',
                            $tx->category->name ?? 'Uncategorized',
                            $tx->payee ?? '',
                            $tx->description ?? '',
                            $tx->amount,
                            $tx->reference ?? '',
                        ]);
                        $exported++;
                    }
                });

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
