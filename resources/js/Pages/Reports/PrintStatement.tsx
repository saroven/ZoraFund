import { Head } from '@inertiajs/react';
import { Printer, ShieldCheck } from 'lucide-react';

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
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val || 0);
    };

    const totalLiquidAssets = accounts.reduce((sum, acc) => sum + (parseFloat(acc.balance) || 0), 0);
    const totalLiabilities = debtSummary?.total_liabilities || 0;

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="min-h-screen bg-white text-slate-900 font-sans p-4 sm:p-8 print:p-0">
            <Head title={`Financial Statement - ${user.name}`} />

            <style>{`
                @media print {
                    @page { margin: 12mm 15mm; size: A4; }
                    body { font-size: 10px !important; color: #000 !important; }
                    .print-title { font-size: 20px !important; }
                    .print-hero { font-size: 22px !important; }
                    .print-section { font-size: 12px !important; }
                    .print-table { font-size: 9px !important; }
                    .print-table th, .print-table td { padding: 4px 8px !important; }
                    .print-card { padding: 12px !important; margin-bottom: 12px !important; }
                }
            `}</style>

            {/* Print Controls Floating Action Bar (Hidden when printing) */}
            <div className="max-w-4xl mx-auto mb-6 print:hidden flex items-center justify-between border-2 border-slate-900 bg-background p-3 font-mono text-xs">
                <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-800" />
                    <span>Official Audited Financial Statement View</span>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handlePrint}
                        className="px-3.5 py-1.5 bg-slate-900 text-white font-bold uppercase hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer text-xs"
                    >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Print / Save PDF</span>
                    </button>
                </div>
            </div>

            {/* Audited Statement Container */}
            <div className="max-w-4xl mx-auto border-2 border-slate-900 p-6 sm:p-8 print:border-none print:p-0 space-y-5">
                {/* Official Letterhead Header */}
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                    <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">PERSONAL WEALTH MANAGEMENT SYSTEM</span>
                        <h1 className="font-serif text-2xl print-title font-bold text-slate-900 tracking-tight">Statement of Financial Position</h1>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">Generated: {statementDate}</p>
                    </div>
                    <div className="text-right font-mono text-[10px]">
                        <span className="font-bold text-slate-900 block font-serif text-base">ZORAFUND AUDIT</span>
                        <span className="text-slate-600 block">Account Holder: {user.name}</span>
                        <span className="text-slate-500 block">{user.email}</span>
                    </div>
                </div>

                {/* Net Worth & Executive Position Hero Card */}
                <div className="bg-background border border-slate-900 p-4 print-card space-y-3 font-mono">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">EXECUTIVE NET WORTH POSITION</span>
                    <div className="flex items-baseline justify-between border-b border-slate-200 pb-2">
                        <span className="text-xs text-slate-700">NET WORTH (Assets - Liabilities):</span>
                        <span className="text-2xl print-hero font-bold text-slate-900 font-serif tabular-nums">
                            {formatCurrency(netWorth)}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-[10px]">
                        <div>
                            <span className="text-slate-500 uppercase block">Total Liquid Assets</span>
                            <span className="font-bold text-slate-900 tabular-nums text-xs block">
                                {formatCurrency(totalLiquidAssets)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block">Total Liabilities & Debts</span>
                            <span className="font-bold text-rose-800 tabular-nums text-xs block">
                                {formatCurrency(totalLiabilities)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Section 1: Liquid Assets Breakdown */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm print-section font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        1. Liquid Accounts & Capital Portfolio
                    </h3>
                    <table className="w-full text-left border border-slate-300 print-table">
                        <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                            <tr>
                                <th className="p-2">Account Name</th>
                                <th className="p-2">Account Type</th>
                                <th className="p-2 text-right">Balance</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-[11px]">
                            {accounts.map((acc: any) => (
                                <tr key={acc.id}>
                                    <td className="p-2 font-bold font-serif text-slate-900 text-xs">{acc.name}</td>
                                    <td className="p-2 text-slate-600 uppercase text-[9px]">{acc.type}</td>
                                    <td className="p-2 text-right font-bold text-slate-900 tabular-nums">
                                        {formatCurrency(acc.balance)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Section 2: Active Liabilities Breakdown */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm print-section font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        2. Outstanding Liabilities & Credit Obligations
                    </h3>
                    {recentDebts && recentDebts.length > 0 ? (
                        <table className="w-full text-left border border-slate-300 print-table">
                            <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                                <tr>
                                    <th className="p-2">Liability Name</th>
                                    <th className="p-2">Institution</th>
                                    <th className="p-2">APR %</th>
                                    <th className="p-2 text-right">Balance Owed</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 text-[11px]">
                                {recentDebts.map((debt: any) => (
                                    <tr key={debt.id}>
                                        <td className="p-2 font-bold font-serif text-slate-900 text-xs">{debt.name}</td>
                                        <td className="p-2 text-slate-600 uppercase text-[9px]">{debt.lender_name || debt.type}</td>
                                        <td className="p-2 text-slate-700">{debt.interest_rate ? `${debt.interest_rate}%` : '0%'}</td>
                                        <td className="p-2 text-right font-bold text-rose-800 tabular-nums">
                                            {formatCurrency(debt.current_balance)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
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
                    <div className="grid grid-cols-3 gap-2 border border-slate-300 p-3 bg-background print-card">
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Monthly Income</span>
                            <span className="font-bold text-emerald-800 tabular-nums text-sm block">
                                {formatCurrency(monthlyTotals?.income || 0)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Monthly Expenses</span>
                            <span className="font-bold text-slate-900 tabular-nums text-sm block">
                                {formatCurrency(monthlyTotals?.expense || 0)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Net Cash Flow</span>
                            <span className="font-bold text-slate-900 tabular-nums text-sm block">
                                {formatCurrency(monthlyTotals?.net || 0)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Official Sign-Off Footer */}
                <div className="pt-4 border-t-2 border-slate-900 flex items-end justify-between font-mono text-[9px] text-slate-500">
                    <div>
                        <span className="font-bold text-slate-900 block">ZoraFund Financial Assurance</span>
                        <span>Audited snapshot of user financial position.</span>
                    </div>
                    <div className="text-right border-t border-slate-900 pt-1 w-40">
                        <span className="font-bold text-slate-900 block uppercase">Verification Signature</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
