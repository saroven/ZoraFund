import { Head, usePage } from '@inertiajs/react';
import { useCurrency } from '@/hooks/useCurrency';
import PrintControlBar from '@/Components/Reports/PrintControlBar';
import PrintFooter from '@/Components/Reports/PrintFooter';
import PrintStyles from '@/Components/Reports/PrintStyles';

interface Debt {
    id: string;
    name: string;
    type: string;
    lender_name: string;
    total_amount: number;
    current_balance: number;
    paid_amount: number;
    interest_rate: number;
    minimum_payment: number;
    status: string;
}

interface Props {
    debts: Debt[];
    exportDate: string;
}

export default function PrintDebts({ debts = [], exportDate }: Props) {
    const { currency, format } = useCurrency();
    const { auth } = usePage<any>().props;
    const user = auth?.user;
    const totalLiabilities = debts.reduce((sum, d) => sum + (parseFloat(String(d.current_balance)) || 0), 0);

    return (
        <div className="min-h-screen bg-white text-slate-900 print:text-black font-sans p-4 sm:p-8 print:p-0">
            <Head title="Liabilities & Debts Statement" />
            <PrintStyles />

            {/* Floating Control Bar (Hidden when printing) */}
            <PrintControlBar title="Official Liabilities Statement Printable View" />

            {/* Printable Document Container */}
            <div className="max-w-4xl mx-auto border-2 border-slate-900 p-6 sm:p-8 print:border-none print:p-0 space-y-5">
                {/* Header */}
                <div className="flex flex-col sm:flex-row items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                    <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">ZORAFUND PERSONAL WEALTH SYSTEM</span>
                        <h1 className="font-serif text-2xl print-title font-bold text-slate-900 tracking-tight">Liabilities & Debts Statement</h1>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">Statement Date: {exportDate} • Active Debt Accounts: {debts.length}</p>
                    </div>
                    <div className="sm:text-right font-mono text-[10px]">
                        <span className="font-bold text-slate-900 block font-serif text-base">LIABILITIES AUDIT</span>
                        {user && (
                            <>
                                <span className="text-slate-600 block">Account Holder: {user?.name || 'Account Holder'}</span>
                                {user?.email && <span className="text-slate-500 block">{user.email}</span>}
                            </>
                        )}
                        <span className="text-slate-500 block">Current Total: {format(totalLiabilities)}</span>
                    </div>
                </div>

                {/* Debts Table */}
                <div className="overflow-x-auto print:overflow-visible">
                    <table className="w-full text-left border border-slate-300 font-mono text-[10px] print-table">
                        <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                            <tr>
                                <th className="p-2">Liability Name</th>
                                <th className="p-2">Type / Lender</th>
                                <th className="p-2">APR %</th>
                                <th className="p-2 text-right">Original Principal ({currency})</th>
                                <th className="p-2 text-right">Current Balance Owed ({currency})</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {debts.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="p-4 text-center text-slate-500 italic">
                                        No active debts or liabilities recorded.
                                    </td>
                                </tr>
                            ) : (
                                debts.map((debt) => (
                                    <tr key={debt.id}>
                                        <td className="p-2">
                                            <strong className="block text-slate-900">{debt.name}</strong>
                                            <span className="text-[9px] text-slate-500 uppercase">{debt.status}</span>
                                        </td>
                                        <td className="p-2">
                                            <span className="uppercase text-[9px] font-bold block">{debt.type}</span>
                                            <span className="text-[9px] text-slate-500">{debt.lender_name}</span>
                                        </td>
                                        <td className="p-2 tabular-nums font-bold">{debt.interest_rate || 0}%</td>
                                        <td className="p-2 text-right tabular-nums">{format(debt.total_amount)}</td>
                                        <td className="p-2 text-right font-bold text-rose-800 tabular-nums">
                                            {format(debt.current_balance)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Summary Card */}
                <div className="bg-background border border-slate-900 p-3 print-card font-mono text-[10px] flex justify-between items-center">
                    <span className="font-bold uppercase text-slate-700">AGGREGATE OUTSTANDING LIABILITIES:</span>
                    <span className="text-lg font-bold font-serif text-slate-900 tabular-nums">{format(totalLiabilities)}</span>
                </div>

                {/* Signature Footer */}
                <PrintFooter assuranceText="This document represents an official liabilities audit statement generated directly from the Personal Wealth System." />
            </div>
        </div>
    );
}
