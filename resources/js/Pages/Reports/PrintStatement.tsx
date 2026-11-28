import { Head } from '@inertiajs/react';
import { useCurrency } from '@/hooks/useCurrency';
import PrintControlBar from '@/Components/Reports/PrintControlBar';
import PrintFooter from '@/Components/Reports/PrintFooter';
import PrintStyles from '@/Components/Reports/PrintStyles';

interface Props {
    user: {
        name: string;
        email: string;
    };
    statementDate: string;
    netWorth: number;
    accounts: any[];
    debtSummary: any;
    recentDebts: any[];
    monthlyTotals: {
        income: number;
        expense: number;
        net: number;
    };
}

export default function PrintStatement({
    user,
    statementDate,
    netWorth,
    accounts = [],
    debtSummary,
    recentDebts = [],
    monthlyTotals,
}: Props) {
    const { currency, format } = useCurrency();
    const totalLiquidAssets = accounts.reduce((sum, acc) => sum + (parseFloat(acc.balance) || 0), 0);
    const totalLiabilities = debtSummary?.total_liabilities || 0;

    return (
        <div className="min-h-screen bg-white text-slate-900 print:text-black font-sans p-4 sm:p-8 print:p-0">
            <Head title={`Financial Statement${user?.name ? ` - ${user.name}` : ''}`} />
            <PrintStyles />

            {/* Print Controls Floating Action Bar (Hidden when printing) */}
            <PrintControlBar title="Official Audited Financial Statement View" />

            {/* Audited Statement Container */}
            <div className="max-w-4xl mx-auto border-2 border-slate-900 p-6 sm:p-8 print:border-none print:p-0 space-y-5">
                {/* Official Letterhead Header */}
                <div className="flex flex-col sm:flex-row items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                    <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">PERSONAL WEALTH MANAGEMENT SYSTEM</span>
                        <h1 className="font-serif text-2xl print-title font-bold text-slate-900 tracking-tight">Statement of Financial Position</h1>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">Generated: {statementDate}</p>
                    </div>
                    <div className="sm:text-right font-mono text-[10px]">
                        <span className="font-bold text-slate-900 block font-serif text-base">ZORAFUND AUDIT</span>
                        <span className="text-slate-600 block">Account Holder: {user?.name || 'Account Holder'}</span>
                        {user?.email && <span className="text-slate-500 block">{user.email}</span>}
                    </div>
                </div>

                {/* Net Worth & Executive Position Hero Card */}
                <div className="bg-background border border-slate-900 p-4 print-card space-y-3 font-mono">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">EXECUTIVE NET WORTH POSITION</span>
                    <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                        <span className="text-xs text-slate-700">NET WORTH (Assets - Liabilities):</span>
                        <span className="text-2xl print-hero font-bold text-slate-900 font-serif tabular-nums">
                            {format(netWorth)}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-[10px]">
                        <div>
                            <span className="text-slate-500 uppercase block">Total Liquid Assets</span>
                            <span className="font-bold text-slate-900 tabular-nums text-xs block">
                                {format(totalLiquidAssets)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block">Total Liabilities & Debts</span>
                            <span className="font-bold text-rose-800 tabular-nums text-xs block">
                                {format(totalLiabilities)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Section 1: Liquid Assets Breakdown */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm print-section font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        1. Liquid Accounts & Capital Portfolio
                    </h3>
                    <div className="overflow-x-auto print:overflow-visible">
                        <table className="w-full text-left border border-slate-300 print-table">
                            <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                                <tr>
                                    <th className="p-2">Account Name</th>
                                    <th className="p-2">Account Type</th>
                                    <th className="p-2 text-right">Balance ({currency})</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 text-[11px]">
                                {accounts.length === 0 ? (
                                    <tr>
                                        <td colSpan={3} className="p-4 text-center text-slate-500 italic">
                                            No liquid accounts recorded.
                                        </td>
                                    </tr>
                                ) : (
                                    accounts.map((acc: any) => (
                                        <tr key={acc.id}>
                                            <td className="p-2 font-bold font-serif text-slate-900 text-xs">{acc.name}</td>
                                            <td className="p-2 text-slate-600 uppercase text-[9px]">{acc.type}</td>
                                            <td className="p-2 text-right font-bold text-slate-900 tabular-nums">
                                                {format(acc.balance)}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Section 2: Active Liabilities Breakdown */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm print-section font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        2. Outstanding Liabilities & Credit Obligations
                    </h3>
                    {recentDebts && recentDebts.length > 0 ? (
                        <div className="overflow-x-auto print:overflow-visible">
                            <table className="w-full text-left border border-slate-300 print-table">
                                <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                                    <tr>
                                        <th className="p-2">Liability Name</th>
                                        <th className="p-2">Institution</th>
                                        <th className="p-2">APR %</th>
                                        <th className="p-2 text-right">Balance Owed ({currency})</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 text-[11px]">
                                    {recentDebts.map((debt: any) => (
                                        <tr key={debt.id}>
                                            <td className="p-2 font-bold font-serif text-slate-900 text-xs">{debt.name}</td>
                                            <td className="p-2 text-slate-600 uppercase text-[9px]">{debt.lender_name || debt.type}</td>
                                            <td className="p-2 text-slate-700">{debt.interest_rate ? `${debt.interest_rate}%` : '0%'}</td>
                                            <td className="p-2 text-right font-bold text-rose-800 tabular-nums">
                                                {format(debt.current_balance)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="p-2 border border-dashed border-slate-300 text-center text-slate-500 text-[10px]">
                            No active liabilities logged.
                        </div>
                    )}
                </div>

                {/* Section 3: Monthly Cash Flow Velocity */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm print-section font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        3. Current Month Cash Flow Summary
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 border border-slate-300 p-3 bg-background print-card">
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Monthly Income</span>
                            <span className="font-bold text-emerald-800 tabular-nums text-sm block">
                                {format(monthlyTotals?.income || 0)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Monthly Expenses</span>
                            <span className="font-bold text-slate-900 tabular-nums text-sm block">
                                {format(monthlyTotals?.expense || 0)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Net Cash Flow</span>
                            <span className="font-bold text-slate-900 tabular-nums text-sm block">
                                {format(monthlyTotals?.net || 0)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Signature Footer */}
                <PrintFooter assuranceText="Audited snapshot of user financial position generated directly from the Personal Wealth System." />
            </div>
        </div>
    );
}
