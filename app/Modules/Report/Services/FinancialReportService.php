<?php

namespace App\Modules\Report\Services;

use App\Modules\Account\Models\Account;
use App\Modules\Account\Services\AccountService;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class FinancialReportService
{
    public function __construct(
        private AccountService $accountService,
        private DebtService $debtService,
        private TransactionService $transactionService,
    ) {}

    /**
     * Get authoritative Statement of Financial Position data.
     * Single source of truth for Overview, Reports, and Balance Sheet exports.
     */
    public function getFinancialPosition(?string $userId = null): array
    {
        $userId = $userId ?? auth()->id();
        abort_unless($userId, 401);

        $accounts = Account::withoutGlobalScopes()
            ->where('user_id', $userId)
            ->active()
            ->get();

        $liquidAccounts = $accounts->whereIn('type', ['bank', 'wallet', 'cash']);
        $savingsAccounts = $accounts->whereIn('type', ['savings', 'deposit', 'fdr', 'dps', 'investment']);
        $creditAccounts = $accounts->where('type', 'credit_card');

        $debtSummary = $this->debtService->getSummary($userId);
        $allDebts = $this->debtService->getAll();

        $netWorth = $this->accountService->getNetWorthFor($userId);
        $totalAssets = (float) $accounts->where('is_included_in_net_worth', true)->sum('balance');
        $totalLiabilities = (float) ($debtSummary['total_liabilities'] ?? 0);

        return [
            'as_of_date' => now()->toDateString(),
            'net_worth' => round($netWorth, 2),
            'total_assets' => round($totalAssets, 2),
            'total_liabilities' => round($totalLiabilities, 2),
            'asset_breakdown' => [
                'liquid' => [
                    'total' => round((float) $liquidAccounts->sum('balance'), 2),
                    'accounts' => $liquidAccounts->values(),
                ],
                'savings_investments' => [
                    'total' => round((float) $savingsAccounts->sum('balance'), 2),
                    'accounts' => $savingsAccounts->values(),
                ],
                'credit_cards' => [
                    'total' => round((float) $creditAccounts->sum('balance'), 2),
                    'accounts' => $creditAccounts->values(),
                ],
            ],
            'liability_breakdown' => [
                'summary' => $debtSummary,
                'debts' => $allDebts,
            ],
            'monthly_totals' => $this->transactionService->getMonthlyTotals(null, null, $userId),
        ];
    }

    /**
     * Get authoritative NBR IT-10B Statement of Assets & Liabilities data.
     * Respects Bangladesh fiscal year boundaries (July 1 - June 30) or calendar years.
     */
    public function getTaxValuation(?string $taxYear = null, ?string $userId = null): array
    {
        $userId = $userId ?? auth()->id();
        abort_unless($userId, 401);

        $taxYear = $taxYear ?? (now()->year - 1).'-'.now()->year;

        if (preg_match('/^(\d{4})-(\d{4})$/', (string) $taxYear, $matches)) {
            $startYear = (int) $matches[1];
            $endYear = (int) $matches[2];
            $startDate = Carbon::createFromDate($startYear, 7, 1)->startOfDay();
            $endDate = Carbon::createFromDate($endYear, 6, 30)->endOfDay();
        } elseif (preg_match('/^\d{4}$/', (string) $taxYear)) {
            $year = (int) $taxYear;
            $startDate = Carbon::createFromDate($year, 1, 1)->startOfDay();
            $endDate = Carbon::createFromDate($year, 12, 31)->endOfDay();
        } else {
            $taxYear = (now()->year - 1).'-'.now()->year;
            $startDate = Carbon::createFromDate(now()->year - 1, 7, 1)->startOfDay();
            $endDate = Carbon::createFromDate(now()->year, 6, 30)->endOfDay();
        }

        $grossInflow = (float) Transaction::where('user_id', $userId)
            ->credits()
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where(fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false))
            ->where('transaction_date', '>=', $startDate->toDateString())
            ->where('transaction_date', '<=', $endDate->toDateString())
            ->sum('amount');

        $grossOutflow = (float) Transaction::where('user_id', $userId)
            ->debits()
            ->whereNull('lending_id')->whereNull('debt_id')
            ->where(fn ($q) => $q->whereNull('metadata->is_allocation')->orWhere('metadata->is_allocation', false))
            ->where('transaction_date', '>=', $startDate->toDateString())
            ->where('transaction_date', '<=', $endDate->toDateString())
            ->sum('amount');

        $financialPosition = $this->getFinancialPosition($userId);

        return [
            'tax_year' => $taxYear,
            'period_start' => $startDate->toDateString(),
            'period_end' => $endDate->toDateString(),
            'gross_income' => round($grossInflow, 2),
            'total_expenses' => round($grossOutflow, 2),
            'net_savings' => round($grossInflow - $grossOutflow, 2),
            'total_assets' => $financialPosition['total_assets'],
            'total_liabilities' => $financialPosition['total_liabilities'],
            'net_wealth' => $financialPosition['net_worth'],
            'liquid_accounts' => $financialPosition['asset_breakdown']['liquid']['accounts'],
            'liabilities' => $financialPosition['liability_breakdown']['debts'],
        ];
    }

    /**
     * Stream transactions CSV export.
     */
    public function streamTransactionsCsv(?string $dateFrom = null, ?string $dateTo = null, ?string $userId = null): StreamedResponse
    {
        $userId = $userId ?? auth()->id();
        abort_unless($userId, 401);

        $dateFrom = $dateFrom ?? now()->startOfYear()->toDateString();
        $dateTo = $dateTo ?? now()->toDateString();

        $transactionQuery = fn () => Transaction::where('user_id', $userId)
            ->with(['account', 'category'])
            ->dateRange($dateFrom, $dateTo)
            ->orderBy('transaction_date', 'desc');

        $fileName = 'transactions_'.now()->format('Y_m_d').'.csv';
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
        ];

        $callback = function () use ($transactionQuery) {
            $file = fopen('php://output', 'w');
            fputcsv($file, ['ID', 'Date', 'Type', 'Account', 'Category', 'Description', 'Amount (BDT)', 'Payee', 'Reference']);

            foreach ($transactionQuery()->cursor() as $tx) {
                fputcsv($file, escape_csv_row([
                    $tx->id,
                    $tx->transaction_date ? $tx->transaction_date->format('Y-m-d') : '',
                    strtoupper($tx->type),
                    $tx->account ? $tx->account->name : 'N/A',
                    $tx->category ? $tx->category->name : 'Uncategorized',
                    $tx->description,
                    $tx->amount,
                    $tx->payee,
                    $tx->reference,
                ]));
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
