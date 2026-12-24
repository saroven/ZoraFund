<?php

namespace App\Modules\Report\Controllers;

use App\Http\Controllers\Controller;
use App\Modules\Account\Services\AccountService;
use App\Modules\Budget\Services\BudgetService;
use App\Modules\Debt\Services\DebtService;
use App\Modules\Goal\Services\GoalService;
use App\Modules\Transaction\Models\Transaction;
use App\Modules\Transaction\Services\TransactionService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

class ReportExportController extends Controller
{
    public function __construct(
        private AccountService $accountService,
        private DebtService $debtService,
        private TransactionService $transactionService,
        private BudgetService $budgetService,
        private GoalService $goalService
    ) {}

    public function exportTransactions(Request $request): SymfonyResponse|Response|RedirectResponse
    {
        if (! $request->user()->canUseFeature('report_exports_enabled')) {
            $planName = $request->user()->currentPlan()?->name ?? 'Free';

            return redirect()->route('reports.index')
                ->with('error', "Your current plan ({$planName}) does not include PDF/CSV report exports. Please upgrade to Pro for unlimited exports.");
        }

        $request->validate([
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
        ]);

        $dateFrom = $request->get('date_from', now()->startOfYear()->toDateString());
        $dateTo = $request->get('date_to', now()->toDateString());

        $transactionQuery = fn () => Transaction::where('user_id', auth()->id())
            ->with(['account', 'category'])
            ->dateRange($dateFrom, $dateTo)
            ->orderBy('transaction_date', 'desc');

        if ($request->get('export') === 'print') {
            return Inertia::render('Reports/PrintTransactions', [
                'transactions' => $transactionQuery()->get(),
                'exportDate' => now()->format('F d, Y'),
            ]);
        }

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

    public function exportDebts(Request $request): SymfonyResponse|Response|RedirectResponse
    {
        if (! $request->user()->canUseFeature('report_exports_enabled')) {
            $planName = $request->user()->currentPlan()?->name ?? 'Free';

            return redirect()->route('reports.index')
                ->with('error', "Your current plan ({$planName}) does not include PDF/CSV report exports. Please upgrade to Pro for unlimited exports.");
        }

        $debts = $this->debtService->getAll();

        if ($request->get('export') === 'print') {
            return Inertia::render('Reports/PrintDebts', [
                'debts' => $debts,
                'exportDate' => now()->format('F d, Y'),
            ]);
        }

        $fileName = 'liabilities_statement_'.now()->format('Y_m_d').'.csv';
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
        ];

        $callback = function () use ($debts) {
            $file = fopen('php://output', 'w');
            fputcsv($file, ['ID', 'Name', 'Type', 'Lender', 'Original Principal (BDT)', 'Current Balance (BDT)', 'Paid Amount (BDT)', 'APR %', 'Minimum Payment', 'Status']);

            foreach ($debts as $debt) {
                fputcsv($file, escape_csv_row([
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
                ]));
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    public function printStatement(Request $request): SymfonyResponse|Response|RedirectResponse
    {
        if (! $request->user()->canUseFeature('report_exports_enabled')) {
            $planName = $request->user()->currentPlan()?->name ?? 'Free';

            return redirect()->route('reports.index')
                ->with('error', "Your current plan ({$planName}) does not include PDF/CSV report exports. Please upgrade to Pro for unlimited exports.");
        }

        $user = auth()->user();
        $netWorth = $this->accountService->getNetWorth();
        $accounts = $this->accountService->getAll();
        $debtSummary = $this->debtService->getSummary();
        $recentDebts = $this->debtService->getAll();

        if ($request->get('export') === 'csv') {
            $fileName = 'financial_statement_'.now()->format('Y_m_d').'.csv';
            $headers = [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
            ];

            $callback = function () use ($user, $netWorth, $accounts, $recentDebts) {
                $file = fopen('php://output', 'w');

                fputcsv($file, ['STATEMENT OF FINANCIAL POSITION']);
                fputcsv($file, escape_csv_row(['Account Holder', $user?->name ?? 'User']));
                fputcsv($file, ['Statement Date', now()->format('F d, Y')]);
                fputcsv($file, ['Net Worth (BDT)', $netWorth]);
                fputcsv($file, []);

                fputcsv($file, ['LIQUID ACCOUNTS']);
                fputcsv($file, ['Account Name', 'Type', 'Balance (BDT)']);
                foreach ($accounts as $acc) {
                    fputcsv($file, escape_csv_row([$acc->name, strtoupper($acc->type), $acc->balance]));
                }
                fputcsv($file, []);

                fputcsv($file, ['OUTSTANDING LIABILITIES']);
                fputcsv($file, ['Liability Name', 'Lender', 'APR %', 'Balance Owed (BDT)']);
                foreach ($recentDebts as $debt) {
                    fputcsv($file, escape_csv_row([$debt->name, $debt->lender_name, $debt->interest_rate ?? 0, $debt->current_balance]));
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
            'monthlyTotals' => $this->transactionService->getMonthlyTotals(null, null, auth()->id()),
        ]);
    }

    public function printTaxCertificate(Request $request): SymfonyResponse|Response|RedirectResponse
    {
        if (! $request->user()->canUseFeature('report_exports_enabled')) {
            $planName = $request->user()->currentPlan()?->name ?? 'Free';

            return redirect()->route('reports.index')
                ->with('error', "Your current plan ({$planName}) does not include PDF/CSV report exports. Please upgrade to Pro for unlimited exports.");
        }

        $user = auth()->user();
        $taxYear = $request->get('tax_year', (now()->year - 1).'-'.now()->year);
        $accounts = $this->accountService->getAll();
        $debtSummary = $this->debtService->getSummary();

        // Parse tax year range (supports '2024-2025' fiscal year or '2024' calendar year)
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

        $totalIncome = Transaction::where('user_id', auth()->id())
            ->credits()
            ->where('transaction_date', '>=', $startDate->toDateString())
            ->where('transaction_date', '<', $endDate->copy()->addDay()->toDateString())
            ->sum('amount');

        $totalExpense = Transaction::where('user_id', auth()->id())
            ->debits()
            ->where('transaction_date', '>=', $startDate->toDateString())
            ->where('transaction_date', '<', $endDate->copy()->addDay()->toDateString())
            ->sum('amount');

        $liquidAssets = collect($accounts)->sum('balance');
        $totalLiabilities = $debtSummary['total_liabilities'] ?? 0;
        $netWorth = $this->accountService->getNetWorth();

        if ($request->get('export') === 'csv') {
            $fileName = 'income_tax_certificate_'.now()->format('Y_m_d').'.csv';
            $headers = [
                'Content-Type' => 'text/csv; charset=UTF-8',
                'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
            ];

            $callback = function () use ($user, $taxYear, $totalIncome, $totalExpense, $liquidAssets, $totalLiabilities, $netWorth) {
                $file = fopen('php://output', 'w');

                fputcsv($file, ['INCOME TAX & NET WEALTH CERTIFICATE']);
                fputcsv($file, escape_csv_row(['Taxpayer Name', $user?->name ?? 'User']));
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

    public function exportBudgetPerformance(Request $request): SymfonyResponse|Response|RedirectResponse
    {
        if (! $request->user()->canUseFeature('report_exports_enabled')) {
            $planName = $request->user()->currentPlan()?->name ?? 'Free';

            return redirect()->route('reports.index')
                ->with('error', "Your current plan ({$planName}) does not include PDF/CSV report exports. Please upgrade to Pro for unlimited exports.");
        }

        $user = auth()->user();
        $month = $request->get('month');
        $budgetOverview = $this->budgetService->getMonthlyBudgetOverview(auth()->id(), $month);

        if ($request->get('export') === 'print') {
            return Inertia::render('Reports/PrintBudgetPerformance', [
                'budgetOverview' => $budgetOverview,
                'user' => ['name' => $user?->name ?? 'Account Holder', 'email' => $user?->email ?? ''],
                'exportDate' => now()->format('F d, Y'),
            ]);
        }

        $fileName = 'budget_performance_'.str_replace('-', '_', $budgetOverview['month']).'.csv';
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
        ];

        $callback = function () use ($budgetOverview, $user) {
            $file = fopen('php://output', 'w');

            fputcsv($file, ['BUDGET PERFORMANCE & VARIANCE ANALYSIS']);
            fputcsv($file, escape_csv_row(['Account Holder', $user?->name ?? 'User']));
            fputcsv($file, ['Target Period', $budgetOverview['month_label']]);
            fputcsv($file, ['Total Budgeted (BDT)', $budgetOverview['total_budgeted']]);
            fputcsv($file, ['Total Actual Spent (BDT)', $budgetOverview['total_spent']]);
            fputcsv($file, ['Available Balance (BDT)', $budgetOverview['remaining_budget']]);
            fputcsv($file, ['Overall Utilization %', $budgetOverview['overall_percentage'].'%']);
            fputcsv($file, []);

            fputcsv($file, ['Category Name', 'Allocated Budget (BDT)', 'Actual Spent (BDT)', 'Variance / Remaining (BDT)', '% Used', 'Status']);
            foreach ($budgetOverview['categories'] as $cat) {
                fputcsv($file, escape_csv_row([
                    $cat['category_name'],
                    $cat['budget_amount'],
                    $cat['spent_amount'],
                    $cat['status'] === 'exceeded' ? '-'.($cat['spent_amount'] - $cat['budget_amount']) : $cat['remaining'],
                    $cat['budget_amount'] > 0 ? $cat['percentage'].'%' : 'N/A',
                    strtoupper($cat['status']),
                ]));
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    public function exportGoalsProgress(Request $request): SymfonyResponse|Response|RedirectResponse
    {
        if (! $request->user()->canUseFeature('report_exports_enabled')) {
            $planName = $request->user()->currentPlan()?->name ?? 'Free';

            return redirect()->route('reports.index')
                ->with('error', "Your current plan ({$planName}) does not include PDF/CSV report exports. Please upgrade to Pro for unlimited exports.");
        }
        $user = auth()->user();
        $goals = $this->goalService->getAll();
        $summary = $this->goalService->getSummary();

        if ($request->get('export') === 'print') {
            return Inertia::render('Reports/PrintGoalsProgress', [
                'goals' => $goals,
                'summary' => $summary,
                'user' => ['name' => $user?->name ?? 'Account Holder', 'email' => $user?->email ?? ''],
                'exportDate' => now()->format('F d, Y'),
            ]);
        }

        $fileName = 'goals_progress_'.now()->format('Y_m_d').'.csv';
        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$fileName}\"",
        ];

        $callback = function () use ($goals, $summary, $user) {
            $file = fopen('php://output', 'w');

            fputcsv($file, ['FINANCIAL SAVINGS & WEALTH GOALS PROGRESS']);
            fputcsv($file, escape_csv_row(['Account Holder', $user?->name ?? 'User']));
            fputcsv($file, ['Export Date', now()->format('F d, Y')]);
            fputcsv($file, ['Active Goals Count', $summary['active'] ?? 0]);
            fputcsv($file, ['Total Target Savings (BDT)', $summary['total_target'] ?? 0]);
            fputcsv($file, ['Total Saved Amount (BDT)', $summary['total_saved'] ?? 0]);
            fputcsv($file, ['Average Completion Rate %', round($summary['overall_progress'] ?? 0).'%']);
            fputcsv($file, []);

            fputcsv($file, ['Goal Name', 'Priority', 'Target Date', 'Target Amount (BDT)', 'Current Saved (BDT)', 'Remaining (BDT)', '% Progress', 'Status']);
            foreach ($goals as $goal) {
                fputcsv($file, escape_csv_row([
                    $goal->name,
                    strtoupper($goal->priority),
                    $goal->target_date ? $goal->target_date->format('Y-m-d') : 'N/A',
                    $goal->target_amount,
                    $goal->current_amount,
                    $goal->remaining_amount,
                    $goal->progress_percentage.'%',
                    strtoupper($goal->status === 'completed' ? 'completed' : ($goal->is_overdue ? 'overdue' : ($goal->is_on_track ? 'on track' : 'lagging'))),
                ]));
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }
}
