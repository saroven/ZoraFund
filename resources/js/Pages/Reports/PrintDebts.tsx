import { Head } from '@inertiajs/react';
import { Printer, ShieldCheck } from 'lucide-react';

interface Debt {
    id: number;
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
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val || 0);
    };

    const totalLiabilities = debts.reduce((sum, d) => sum + (parseFloat(String(d.current_balance)) || 0), 0);

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="min-h-screen bg-white text-slate-900 font-sans p-4 sm:p-8 print:p-0">
            <Head title="Liabilities & Debts Statement" />

            <style>{`
                @media print {
                    @page { margin: 12mm 15mm; size: A4; }
                    body { font-size: 9.5px !important; color: #000 !important; }
                    .print-title { font-size: 18px !important; }
                    .print-table { font-size: 8.5px !important; }
                    .print-table th, .print-table td { padding: 3px 6px !important; }
                    .print-card { padding: 8px 12px !important; }
                }
            `}</style>

            {/* Floating Control Bar (Hidden when printing) */}
            <div className="max-w-4xl mx-auto mb-6 print:hidden flex items-center justify-between border-2 border-slate-900 bg-background p-3 font-mono text-xs">
                <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-800" />
                    <span>Official Liabilities Statement Printable View</span>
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
                        <h1 className="font-serif text-2xl print-title font-bold text-slate-900 tracking-tight">Liabilities & Debts Statement</h1>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">Statement Date: {exportDate} • Active Debt Accounts: {debts.length}</p>
                    </div>
                    <div className="text-right font-mono text-[10px]">
                        <span className="font-bold text-slate-900 block font-serif text-base">LIABILITIES AUDIT</span>
                        <span className="text-slate-500 block">Current Total: {formatCurrency(totalLiabilities)}</span>
                    </div>
                </div>

                {/* Debts Table */}
                <table className="w-full text-left border border-slate-300 font-mono text-[10px] print-table">
                    <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                        <tr>
                            <th className="p-2">Liability Name</th>
                            <th className="p-2">Type / Lender</th>
                            <th className="p-2">APR %</th>
                            <th className="p-2 text-right">Original Principal</th>
                            <th className="p-2 text-right">Current Balance Owed</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                        {debts.map((debt) => (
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
                                <td className="p-2 text-right tabular-nums">{formatCurrency(debt.total_amount)}</td>
                                <td className="p-2 text-right font-bold text-rose-800 tabular-nums">
                                    {formatCurrency(debt.current_balance)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {/* Summary Card */}
                <div className="bg-background border border-slate-900 p-3 print-card font-mono text-[10px] flex justify-between items-center">
                    <span className="font-bold uppercase text-slate-700">AGGREGATE OUTSTANDING LIABILITIES:</span>
                    <span className="text-lg font-bold font-serif text-slate-900 tabular-nums">{formatCurrency(totalLiabilities)}</span>
                </div>

                {/* Footer Assurance */}
                <div className="pt-4 border-t border-slate-200 text-center font-mono text-[9px] text-slate-500">
                    This document represents an official liabilities audit statement generated directly from the Personal Wealth System.
                </div>
            </div>
        </div>
    );
}
