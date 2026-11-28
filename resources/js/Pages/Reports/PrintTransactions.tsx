import { Head, usePage } from '@inertiajs/react';
import { formatDisplayDate } from '@/lib/formatters';
import { useCurrency } from '@/hooks/useCurrency';
import PrintControlBar from '@/Components/Reports/PrintControlBar';
import PrintFooter from '@/Components/Reports/PrintFooter';
import PrintStyles from '@/Components/Reports/PrintStyles';

interface Transaction {
    id: string;
    transaction_date: string;
    type: string;
    amount: number;
    description: string;
    payee?: string;
    reference?: string;
    account?: { name: string };
    category?: { name: string };
}

interface Props {
    transactions: Transaction[];
    exportDate: string;
}

export default function PrintTransactions({ transactions = [], exportDate }: Props) {
    const { currency, format } = useCurrency();
    const { auth } = usePage<any>().props;
    const user = auth?.user;

    return (
        <div className="min-h-screen bg-white text-slate-900 print:text-black font-sans p-4 sm:p-8 print:p-0">
            <Head title="Transaction Ledger Report" />
            <PrintStyles />

            {/* Responsive Floating Control Bar (Hidden when printing) */}
            <PrintControlBar title="Official Transaction Ledger Printable View" />

            {/* Printable Document Container */}
            <div className="max-w-4xl mx-auto border-2 border-slate-900 p-6 sm:p-8 print:border-none print:p-0 space-y-5">
                {/* Header */}
                <div className="flex flex-col sm:flex-row items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                    <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">ZORAFUND PERSONAL WEALTH SYSTEM</span>
                        <h1 className="font-serif text-2xl print-title font-bold text-slate-900 tracking-tight">Transaction Ledger Statement</h1>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">Export Date: {exportDate} • Total Records: {transactions.length}</p>
                    </div>
                    <div className="sm:text-right font-mono text-[10px]">
                        <span className="font-bold text-slate-900 block font-serif text-base">OFFICIAL AUDIT</span>
                        {user && (
                            <>
                                <span className="text-slate-600 block">Account Holder: {user?.name || 'Account Holder'}</span>
                                {user?.email && <span className="text-slate-500 block">{user.email}</span>}
                            </>
                        )}
                        <span className="text-slate-500 block">System Ledger</span>
                    </div>
                </div>

                {/* Ledger Data Table */}
                <div className="overflow-x-auto print:overflow-visible">
                    <table className="w-full text-left border border-slate-300 font-mono text-[10px] print-table">
                        <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                            <tr>
                                <th className="p-2">Date</th>
                                <th className="p-2">Type</th>
                                <th className="p-2">Account / Category</th>
                                <th className="p-2">Description / Payee</th>
                                <th className="p-2 text-right">Amount ({currency})</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                            {transactions.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="p-4 text-center text-slate-500 italic">
                                        No transactions recorded.
                                    </td>
                                </tr>
                            ) : (
                                transactions.map((tx) => (
                                    <tr key={tx.id}>
                                        <td className="p-2 tabular-nums">{tx.transaction_date ? formatDisplayDate(tx.transaction_date) : '-'}</td>
                                        <td className="p-2 uppercase font-bold text-[9px]">
                                            <span className={tx.type === 'credit' ? 'text-emerald-800' : 'text-slate-900'}>{tx.type}</span>
                                        </td>
                                        <td className="p-2">
                                            <strong className="block text-slate-900">{tx.account?.name || 'N/A'}</strong>
                                            <span className="text-[9px] text-slate-500 block">{tx.category?.name || 'Uncategorized'}</span>
                                        </td>
                                        <td className="p-2">
                                            <span>{tx.description}</span>
                                            {tx.payee && <span className="text-[9px] text-slate-500 block">Payee: {tx.payee}</span>}
                                        </td>
                                        <td className="p-2 text-right font-bold tabular-nums">
                                            {format(tx.amount)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Signature Footer */}
                <PrintFooter assuranceText="This document represents an audited transaction history snapshot generated directly from the Personal Wealth System." />
            </div>
        </div>
    );
}
