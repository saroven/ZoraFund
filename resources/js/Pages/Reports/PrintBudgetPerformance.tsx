import { Head } from '@inertiajs/react';
import { useCurrency } from '@/hooks/useCurrency';
import PrintControlBar from '@/Components/Reports/PrintControlBar';
import PrintFooter from '@/Components/Reports/PrintFooter';
import PrintStyles from '@/Components/Reports/PrintStyles';

interface CategoryBudget {
    id?: string;
    category_id: string;
    category_name: string;
    category_color?: string;
    budget_amount: number;
    spent_amount: number;
    remaining: number;
    percentage: number;
    status: 'good' | 'warning' | 'exceeded' | 'unbudgeted';
    notes?: string;
}

interface BudgetOverview {
    month: string;
    month_label: string;
    total_budgeted: number;
    total_spent: number;
    remaining_budget: number;
    overall_percentage: number;
    categories: CategoryBudget[];
}

interface Props {
    budgetOverview: BudgetOverview;
    user: {
        name: string;
        email: string;
    };
    exportDate: string;
}

export default function PrintBudgetPerformance({ budgetOverview, user, exportDate }: Props) {
    const { currency, format } = useCurrency();
    return (
        <div className="min-h-screen bg-white text-slate-900 print:text-black font-sans p-4 sm:p-8 print:p-0">
            <Head title={`Budget Performance Report - ${budgetOverview.month_label}`} />
            <PrintStyles />

            {/* Print Controls Floating Action Bar (Hidden when printing) */}
            <PrintControlBar title="Official Budget vs. Actual Spending Performance Report" />

            {/* Printable Document Container */}
            <div className="max-w-4xl mx-auto border-2 border-slate-900 p-6 sm:p-8 print:border-none print:p-0 space-y-5">
                {/* Official Letterhead Header */}
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                    <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">ZORAFUND PERSONAL WEALTH SYSTEM</span>
                        <h1 className="font-serif text-2xl print-title font-bold text-slate-900 tracking-tight">Budget Performance & Variance Analysis</h1>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">Target Period: {budgetOverview.month_label} • Generated: {exportDate}</p>
                    </div>
                    <div className="text-right font-mono text-[10px]">
                        <span className="font-bold text-slate-900 block font-serif text-base">BUDGET AUDIT</span>
                        <span className="text-slate-600 block">Account Holder: {user.name}</span>
                        <span className="text-slate-500 block">{user.email}</span>
                    </div>
                </div>

                {/* Aggregate Performance Summary Card */}
                <div className="bg-background border border-slate-900 p-3 print-card space-y-2 font-mono">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">MONTHLY BUDGET PERFORMANCE OVERVIEW</span>
                    <div className="grid grid-cols-4 gap-2 text-[10px] pt-1">
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Total Budgeted</span>
                            <span className="font-bold text-slate-900 tabular-nums text-xs block">
                                {format(budgetOverview.total_budgeted)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Actual Spent</span>
                            <span className="font-bold text-slate-900 tabular-nums text-xs block">
                                {format(budgetOverview.total_spent)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Available Balance</span>
                            <span className="font-bold text-emerald-800 tabular-nums text-xs block">
                                {format(budgetOverview.remaining_budget)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Budget Utilization</span>
                            <span className={`font-bold tabular-nums text-xs block ${budgetOverview.overall_percentage > 100 ? 'text-rose-800' : 'text-slate-900'}`}>
                                {budgetOverview.overall_percentage}%
                            </span>
                        </div>
                    </div>
                </div>

                {/* Category Performance Variance Table */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        Category Budget vs. Actual Variance
                    </h3>
                    <table className="w-full text-left border border-slate-300 print-table">
                        <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                            <tr>
                                <th className="p-2">Category</th>
                                <th className="p-2 text-right">Budget ({currency})</th>
                                <th className="p-2 text-right">Actual Spent ({currency})</th>
                                <th className="p-2 text-right">Variance (Remaining)</th>
                                <th className="p-2 text-right">% Used</th>
                                <th className="p-2 text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-[10px]">
                            {budgetOverview.categories.map((cat) => (
                                <tr key={cat.category_id}>
                                    <td className="p-2 font-bold font-serif text-slate-900 text-xs">{cat.category_name}</td>
                                    <td className="p-2 text-right tabular-nums">{cat.budget_amount > 0 ? format(cat.budget_amount) : 'Unbudgeted'}</td>
                                    <td className="p-2 text-right font-bold tabular-nums text-slate-900">{format(cat.spent_amount)}</td>
                                    <td className={`p-2 text-right font-bold tabular-nums ${cat.status === 'exceeded' ? 'text-rose-800' : 'text-emerald-800'}`}>
                                        {cat.status === 'exceeded' ? `-${format(cat.spent_amount - cat.budget_amount)}` : format(cat.remaining)}
                                    </td>
                                    <td className="p-2 text-right tabular-nums font-bold">{cat.budget_amount > 0 ? `${cat.percentage}%` : 'N/A'}</td>
                                    <td className="p-2 text-center uppercase font-bold text-[9px]">
                                        <span className={`px-1.5 py-0.5 rounded border ${
                                            cat.status === 'exceeded' ? 'border-rose-800 bg-rose-50 text-rose-800' :
                                            cat.status === 'warning' ? 'border-amber-800 bg-amber-50 text-amber-800' :
                                            cat.status === 'good' ? 'border-emerald-800 bg-emerald-50 text-emerald-800' :
                                            'border-slate-300 bg-slate-100 text-slate-600'
                                        }`}>
                                            {cat.status}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Signature Footer */}
                <PrintFooter assuranceText="This document represents an audited budget performance variance analysis snapshot generated directly from the Personal Wealth System." />
            </div>
        </div>
    );
}
