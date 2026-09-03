<?php

namespace App\Modules\Report\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Services\AccountService;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class ReportExportController extends Controller
{
    public function __construct(
        private AccountService $accountService,
        private DebtService $debtService,
        private TransactionService $transactionService
    ) {}

    public function exportTransactions(Request $request): SymfonyResponse|Response
    {
        $dateFrom = $request->get('date_from', now()->startOfYear()->toDateString());
        $dateTo = $request->get('date_to', now()->toDateString());

        $transactions = Transaction::where('user_id', auth()->id())
            ->with(['account', 'category'])
            ->dateRange($dateFrom, $dateTo)
            ->orderBy('transaction_date', 'desc')
            ->get();

        if ($request->get('export') === 'print') {
            return Inertia::render('Reports/PrintTransactions', [
                'transactions' => $transactions,
                'exportDate' => now()->format('F d, Y'),
            ]);
        }

        $fileName = 'transactions_' . now()->format('Y_m_d') . '.csv';
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
        ];

        $callback = function () use ($transactions) {
            $file = fopen('php://output', 'w');
            fputcsv($file, ['ID', 'Date', 'Type', 'Account', 'Category', 'Description', 'Amount (BDT)', 'Payee', 'Reference']);

            foreach ($transactions as $tx) {
                fputcsv($file, [
                    $tx->id,
                    $tx->transaction_date ? $tx->transaction_date->format('Y-m-d') : '',
                    strtoupper($tx->type),
                    $tx->account ? $tx->account->name : 'N/A',
                    $tx->category ? $tx->category->name : 'Uncategorized',
                    $tx->description,
                    $tx->amount,
                    $tx->payee,
                    $tx->reference,
                ]);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    public function exportDebts(Request $request): SymfonyResponse|Response
    {
        $debts = $this->debtService->getAll();

        if ($request->get('export') === 'print') {
            return Inertia::render('Reports/PrintDebts', [
                'debts' => $debts,
                'exportDate' => now()->format('F d, Y'),
            ]);
        }

        $fileName = 'liabilities_statement_' . now()->format('Y_m_d') . '.csv';
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
        ];

        $callback = function () use ($debts) {
            $file = fopen('php://output', 'w');
            fputcsv($file, ['ID', 'Name', 'Type', 'Lender', 'Original Principal (BDT)', 'Current Balance (BDT)', 'Paid Amount (BDT)', 'APR %', 'Minimum Payment', 'Status']);

            foreach ($debts as $debt) {
                fputcsv($file, [
                    $debt->id,
                    $debt->name,
                    strtoupper($debt->type),
                    $debt->lender_name,
                    $debt->total_amount,
                    $debt->current_balance,
                    $debt->paid_amount,
                    $debt->interest_rate ?? 0,
                    $debt->minimum_payment ?? 0,
                    strtoupper($debt->status),
                ]);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    public function printStatement(Request $request): SymfonyResponse|Response
    {
        $user = auth()->user();
        $netWorth = $this->accountService->getNetWorth();
        $accounts = $this->accountService->getAll();
        $debtSummary = $this->debtService->getSummary();
        $recentDebts = $this->debtService->getAll();

        if ($request->get('export') === 'csv') {
            $fileName = 'financial_statement_' . now()->format('Y_m_d') . '.csv';
            $headers = [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
            ];

            $callback = function () use ($user, $netWorth, $accounts, $debtSummary, $recentDebts) {
                $file = fopen('php://output', 'w');
                
                fputcsv($file, ['STATEMENT OF FINANCIAL POSITION']);
                fputcsv($file, ['Account Holder', $user?->name ?? 'User']);
                fputcsv($file, ['Statement Date', now()->format('F d, Y')]);
                fputcsv($file, ['Net Worth (BDT)', $netWorth]);
                fputcsv($file, []);

                fputcsv($file, ['LIQUID ACCOUNTS']);
                fputcsv($file, ['Account Name', 'Type', 'Balance (BDT)']);
                foreach ($accounts as $acc) {
                    fputcsv($file, [$acc->name, strtoupper($acc->type), $acc->balance]);
                }
                fputcsv($file, []);

                fputcsv($file, ['OUTSTANDING LIABILITIES']);
                fputcsv($file, ['Liability Name', 'Lender', 'APR %', 'Balance Owed (BDT)']);
                foreach ($recentDebts as $debt) {
                    fputcsv($file, [$debt->name, $debt->lender_name, $debt->interest_rate ?? 0, $debt->current_balance]);
                }

                fclose($file);
            };

            return response()->stream($callback, 200, $headers);
        }

        return Inertia::render('Reports/PrintStatement', [
            'user' => ['name' => $user?->name ?? 'Account Holder', 'email' => $user?->email ?? ''],
            'statementDate' => now()->format('F d, Y'),
            'netWorth' => $netWorth,
            'accounts' => $accounts,
            'debtSummary' => $debtSummary,
            'recentDebts' => $recentDebts,
            'monthlyTotals' => $this->transactionService->getMonthlyTotals(),
        ]);
    }

    public function printTaxCertificate(Request $request): SymfonyResponse|Response
    {
        $user = auth()->user();
        $taxYear = $request->get('tax_year', (now()->year - 1) . '-' . now()->year);
        $accounts = $this->accountService->getAll();
        $debtSummary = $this->debtService->getSummary();
        $totalIncome = Transaction::where('user_id', auth()->id())->credits()->thisYear()->sum('amount');
        $totalExpense = Transaction::where('user_id', auth()->id())->debits()->thisYear()->sum('amount');
        $liquidAssets = collect($accounts)->sum('balance');
        $totalLiabilities = $debtSummary['total_liabilities'] ?? 0;
        $netWorth = $this->accountService->getNetWorth();

        if ($request->get('export') === 'csv') {
            $fileName = 'income_tax_certificate_' . now()->format('Y_m_d') . '.csv';
            $headers = [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
            ];

            $callback = function () use ($user, $taxYear, $totalIncome, $totalExpense, $liquidAssets, $totalLiabilities, $netWorth) {
                $file = fopen('php://output', 'w');
                
                fputcsv($file, ['INCOME TAX & NET WEALTH CERTIFICATE']);
                fputcsv($file, ['Taxpayer Name', $user?->name ?? 'User']);
                fputcsv($file, ['Tax Assessment Year', $taxYear]);
                fputcsv($file, ['Issued Date', now()->format('F d, Y')]);
                fputcsv($file, []);

                fputcsv($file, ['FINANCIAL VALUATION METRIC', 'AMOUNT (BDT)']);
                fputcsv($file, ['Total Gross Inflows (Income)', $totalIncome]);
                fputcsv($file, ['Total Gross Outflows (Expense)', $totalExpense]);
                fputcsv($file, ['Net Surplus Inflow', $totalIncome - $totalExpense]);
                fputcsv($file, ['Liquid Capital Assets', $liquidAssets]);
                fputcsv($file, ['Total Outstanding Liabilities', $totalLiabilities]);
                fputcsv($file, ['Assessed Net Wealth (IT-10B)', $netWorth]);

                fclose($file);
            };

            return response()->stream($callback, 200, $headers);
        }

        return Inertia::render('Reports/PrintTaxCertificate', [
            'user' => ['name' => $user?->name ?? 'Account Holder', 'email' => $user?->email ?? ''],
            'taxYear' => $taxYear,
            'certificateDate' => now()->format('F d, Y'),
            'netWorth' => $netWorth,
            'liquidAssets' => $liquidAssets,
            'totalLiabilities' => $totalLiabilities,
            'totalIncome' => (float) $totalIncome,
            'totalExpense' => (float) $totalExpense,
        ]);
    }
}
