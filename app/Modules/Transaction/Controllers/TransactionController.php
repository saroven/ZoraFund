<?php

namespace App\Modules\Transaction\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Models\Account;
use App\Modules\Transaction\Models\Category;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Requests\ImportCsvRequest;
use App\Modules\Transaction\Requests\StoreCategoryRequest;
use App\Modules\Transaction\Requests\StoreTransactionRequest;
use App\Modules\Transaction\Requests\UpdateTransactionRequest;
use App\Modules\Transaction\Services\CsvImportService;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Gate;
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
            'min_amount', 'max_amount', 'is_recurring', 'tag', 'tags',
        ]);

        return Inertia::render('Transactions/Index', [
            'transactions' => $this->transactionService->getPaginated(20, $filters, auth()->id()),
            'accounts' => Account::active()->get(['id', 'name', 'type']),
            'categories' => Category::userCategories(auth()->id())->get(['id', 'name', 'type', 'color', 'is_system']),
            'customCategories' => Category::custom(auth()->id())->get(['id', 'name', 'type', 'color']),
            'summary' => $this->transactionService->getTransactionSummary($filters, auth()->id()),
            'filters' => $filters,
            'allTags' => $this->transactionService->getAllTags(auth()->id()),
            'receiptUploadsEnabled' => auth()->user()->canUseFeature('receipt_uploads_enabled'),
        ]);
    }

    public function create(): RedirectResponse
    {
        return redirect()->route('transactions.index', ['action' => 'create']);
    }

    public function store(StoreTransactionRequest $request): RedirectResponse
    {
        if ($request->hasFile('receipt') && ! auth()->user()->canUseFeature('receipt_uploads_enabled')) {
            return redirect()->back()
                ->with('error', 'Receipt upload is a Pro feature. Please upgrade your subscription to attach receipts.');
        }

        $data = $request->validated();
        unset($data['receipt']);

        $transaction = $this->transactionService->create($data);

        if ($request->hasFile('receipt')) {
            $this->transactionService->attachReceipt($transaction, $request->file('receipt'), auth()->id());
        }

        return redirect()->back()
            ->with('success', 'Transaction recorded successfully.');
    }

    public function show(Transaction $transaction): RedirectResponse
    {
        Gate::authorize('view', $transaction);

        return redirect()->route('transactions.index', ['search' => $transaction->description ?? $transaction->reference]);
    }

    public function edit(Transaction $transaction): RedirectResponse
    {
        Gate::authorize('view', $transaction);

        return redirect()->route('transactions.index', ['edit' => $transaction->id]);
    }

    public function update(UpdateTransactionRequest $request, Transaction $transaction): RedirectResponse
    {
        Gate::authorize('update', $transaction);

        if ($request->hasFile('receipt') && ! auth()->user()->canUseFeature('receipt_uploads_enabled')) {
            return redirect()->back()
                ->with('error', 'Receipt upload is a Pro feature. Please upgrade your subscription to attach receipts.');
        }

        $data = $request->validated();
        unset($data['receipt']);

        $this->transactionService->update($transaction, $data);

        if ($request->hasFile('receipt')) {
            $this->transactionService->attachReceipt($transaction, $request->file('receipt'), auth()->id());
        }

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

    public function destroyReceipt(Transaction $transaction): RedirectResponse
    {
        Gate::authorize('update', $transaction);

        $this->transactionService->detachReceipt($transaction);

        return redirect()->back()
            ->with('success', 'Receipt removed successfully.');
    }

    public function storeCategory(StoreCategoryRequest $request): RedirectResponse
    {
        Gate::authorize('create', Category::class);

        $validated = $request->validated();

        // Normalize credit -> income, debit -> expense, transfer -> transfer to match the DB enum
        $typeMap = [
            'credit' => 'income',
            'income' => 'income',
            'debit' => 'expense',
            'expense' => 'expense',
            'transfer' => 'transfer',
        ];
        $validated['type'] = $typeMap[$validated['type']] ?? 'expense';

        // Owner comes from the BelongsToUser trait (web context only).
        Category::create($validated);

        return back()->with('success', 'Category created successfully.');
    }

    public function destroyCategory(string $category): RedirectResponse
    {
        // Scoped lookup: cross-user and system UUIDs all 404 alike (no oracle).
        $cat = Category::find($category);

        if (! $cat) {
            return back()->with('error', 'Category not found.');
        }

        Gate::authorize('delete', $cat);

        $cat->delete();

        return back()->with('success', 'Category deleted successfully.');
    }

    public function import(ImportCsvRequest $request): RedirectResponse
    {
        $result = $this->csvImportService->validateAndImport(
            $request->file('csv_file'),
            $request->account_id
        );

        if (! $result['success']) {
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

        $filters = $request->only([
            'type', 'account_id', 'category_id',
            'date_from', 'date_to', 'search',
            'min_amount', 'max_amount', 'is_recurring', 'tag', 'tags',
        ]);
        $exportUserId = auth()->id();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="zorafund_transactions_'.date('Y-m-d').'.csv"',
        ];

        $callback = function () use ($maxRecords, $filters, $exportUserId) {
            $file = fopen('php://output', 'w');

            // Prepend UTF-8 BOM so Excel on Windows properly recognizes encoding
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));

            fputcsv($file, ['ID', 'Date', 'Type', 'Account', 'Destination Account', 'Category', 'Payee', 'Description', 'Amount (BDT)', 'Reference', 'Tags']);

            // cursor() streams safely on UUID keys (chunkById conflicts with
            // custom date ordering and lexicographic paging); cap with counter.
            $exported = 0;
            $query = $this->transactionService->buildExportQuery($filters, $exportUserId);

            foreach ($query->cursor() as $tx) {
                if ($exported >= $maxRecords) {
                    break;
                }
                $formattedDate = $tx->transaction_date
                    ? Carbon::parse($tx->transaction_date)->toDateString()
                    : '';

                fputcsv($file, escape_csv_row([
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
                    implode(',', (array) ($tx->tags ?? [])),
                ]));
                $exported++;
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
