import { Head } from '@inertiajs/react';
import { Printer, ShieldCheck } from 'lucide-react';

interface Transaction {
    id: number;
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
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val || 0);
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="min-h-screen bg-white text-slate-900 font-sans p-4 sm:p-8 print:p-0">
            <Head title="Transaction Ledger Report" />

            <style>{`
                @media print {
                    @page { margin: 12mm 15mm; size: A4; }
                    body { font-size: 9px !important; color: #000 !important; }
                    .print-title { font-size: 18px !important; }
                    .print-table { font-size: 8.5px !important; }
                    .print-table th, .print-table td { padding: 3px 6px !important; }
                }
            `}</style>

            {/* Floating Control Bar (Hidden when printing) */}
            <div className="max-w-4xl mx-auto mb-6 print:hidden flex items-center justify-between border-2 border-slate-900 bg-background p-3 font-mono text-xs">
                <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-800" />
                    <span>Official Transaction Ledger Printable View</span>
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

            {/* Printable Document Container */}
            <div className="max-w-4xl mx-auto border-2 border-slate-900 p-6 sm:p-8 print:border-none print:p-0 space-y-5">
                {/* Header */}
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                    <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">ZORAFUND PERSONAL WEALTH SYSTEM</span>
                        <h1 className="font-serif text-2xl print-title font-bold text-slate-900 tracking-tight">Transaction Ledger Statement</h1>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">Export Date: {exportDate} • Total Records: {transactions.length}</p>
                    </div>
                    <div className="text-right font-mono text-[10px]">
                        <span className="font-bold text-slate-900 block font-serif text-base">OFFICIAL AUDIT</span>
                        <span className="text-slate-500 block">System Ledger</span>
                    </div>
                </div>

                {/* Ledger Data Table */}
                <table className="w-full text-left border border-slate-300 font-mono text-[10px] print-table">
                    <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                        <tr>
                            <th className="p-2">Date</th>
                            <th className="p-2">Type</th>
                            <th className="p-2">Account / Category</th>
                            <th className="p-2">Description / Payee</th>
                            <th className="p-2 text-right">Amount (BDT)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {transactions.map((tx) => (
                            <tr key={tx.id}>
                                <td className="p-2 tabular-nums">{tx.transaction_date ? new Date(tx.transaction_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}</td>
                                <td className="p-2 uppercase font-bold text-[9px]">
                                    <span className={tx.type === 'income' ? 'text-emerald-800' : 'text-slate-900'}>{tx.type}</span>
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
                                    {formatCurrency(tx.amount)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Footer Assurance */}
                <div className="pt-4 border-t border-slate-200 text-center font-mono text-[9px] text-slate-500">
                    This document represents an audited transaction history snapshot generated directly from the Personal Wealth System.
                </div>
            </div>
        </div>
    );
}
