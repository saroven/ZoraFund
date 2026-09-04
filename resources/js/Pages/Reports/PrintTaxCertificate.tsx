import { Head } from '@inertiajs/react';
import { Printer, FileText } from 'lucide-react';

interface Props {
    user: {
        name: string;
        email: string;
    };
    taxYear: string;
    certificateDate: string;
    netWorth: number;
    liquidAssets: number;
    totalLiabilities: number;
    totalIncome: number;
    totalExpense: number;
}

export default function PrintTaxCertificate({
    user,
    taxYear,
    certificateDate,
    netWorth,
    liquidAssets,
    totalLiabilities,
    totalIncome,
    totalExpense,
}: Props) {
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
            <Head title={`Tax Certificate - ${user.name} (${taxYear})`} />

            <style>{`
                @media print {
                    @page { margin: 12mm 15mm; size: A4; }
                    body { font-size: 10px !important; color: #000 !important; }
                    .print-title { font-size: 20px !important; }
                    .print-hero { font-size: 22px !important; }
                    .print-section { font-size: 12px !important; }
                    .print-table { font-size: 9px !important; }
                    .print-table th, .print-table td { padding: 4px 8px !important; }
                    .print-card { padding: 10px !important; margin-bottom: 10px !important; }
                }
            `}</style>

            {/* Print Controls Action Bar */}
            <div className="max-w-4xl mx-auto mb-6 print:hidden flex items-center justify-between border-2 border-slate-900 bg-background p-3 font-mono text-xs">
                <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-800" />
                    <span>Official Tax Valuation & Income Certificate</span>
                </div>
                <button
                    onClick={handlePrint}
                    className="px-3.5 py-1.5 bg-slate-900 text-white font-bold uppercase hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer text-xs"
                >
                    <Printer className="h-3.5 w-3.5" />
                    <span>Print / Save Tax PDF</span>
                </button>
            </div>

            {/* Tax Certificate Document Container */}
            <div className="max-w-4xl mx-auto border-2 border-slate-900 p-6 sm:p-8 print:border-none print:p-0 space-y-6">
                {/* Official Letterhead Header */}
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                    <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">OFFICIAL WEALTH AUDIT STATEMENT</span>
                        <h1 className="font-serif text-2xl print-title font-bold text-slate-900 tracking-tight">Income Tax Valuation Certificate</h1>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">Assessment Year: {taxYear} • Issued: {certificateDate}</p>
                    </div>
                    <div className="text-right font-mono text-[10px]">
                        <span className="font-bold text-slate-900 block font-serif text-base">ZORAFUND CERTIFIED</span>
                        <span className="text-slate-600 block">Taxpayer: {user.name}</span>
                        <span className="text-slate-500 block">{user.email}</span>
                    </div>
                </div>

                {/* Declaration Block */}
                <div className="p-3 border border-slate-900 bg-background font-mono text-[10px] space-y-1 print-card">
                    <span className="font-bold uppercase text-slate-900 block">TO WHOM IT MAY CONCERN</span>
                    <p className="text-slate-700 leading-normal">
                        This is to certify that the financial position, income streams, and total net assets for taxpayer <strong className="text-slate-900">{user.name}</strong> for the assessment period <strong className="text-slate-900">{taxYear}</strong> have been recorded in the audited ZoraFund Personal Wealth Management System as follows:
                    </p>
                </div>

                {/* Section 1: Income & Expenditure Valuation */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm print-section font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        1. Taxable Income & Outflow Valuation
                    </h3>
                    <table className="w-full text-left border border-slate-300 print-table">
                        <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                            <tr>
                                <th className="p-2">Financial Category</th>
                                <th className="p-2 text-right">Annual Value (BDT)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-[10px]">
                            <tr>
                                <td className="p-2 font-serif font-bold text-slate-900 text-xs">Total Gross Inflows (Income / Yields)</td>
                                <td className="p-2 text-right font-bold text-emerald-800 tabular-nums text-xs">{formatCurrency(totalIncome)}</td>
                            </tr>
                            <tr>
                                <td className="p-2 font-serif font-bold text-slate-900 text-xs">Total Annual Outflows (Expenses & Debits)</td>
                                <td className="p-2 text-right font-bold text-slate-900 tabular-nums text-xs">{formatCurrency(totalExpense)}</td>
                            </tr>
                            <tr className="bg-background font-bold">
                                <td className="p-2 font-serif text-slate-900 text-xs">Net Taxable Surplus Inflow</td>
                                <td className="p-2 text-right font-bold text-slate-900 tabular-nums text-xs">{formatCurrency(totalIncome - totalExpense)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* Section 2: Assessed Net Wealth Breakdown */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm print-section font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        2. Net Asset & Wealth Statement
                    </h3>
                    <table className="w-full text-left border border-slate-300 print-table">
                        <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                            <tr>
                                <th className="p-2">Asset / Liability Category</th>
                                <th className="p-2 text-right">Assessed Valuation (BDT)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-[10px]">
                            <tr>
                                <td className="p-2 font-serif font-bold text-slate-900 text-xs">Liquid Capital Holdings & Bank Deposits</td>
                                <td className="p-2 text-right font-bold text-slate-900 tabular-nums text-xs">{formatCurrency(liquidAssets)}</td>
                            </tr>
                            <tr>
                                <td className="p-2 font-serif font-bold text-slate-900 text-xs">Total Outstanding Debts & Liabilities</td>
                                <td className="p-2 text-right font-bold text-rose-800 tabular-nums text-xs">({formatCurrency(totalLiabilities)})</td>
                            </tr>
                            <tr className="bg-background font-bold text-xs">
                                <td className="p-2 font-serif text-slate-900">Total Net Assessed Wealth (IT-10B Equivalent)</td>
                                <td className="p-2 text-right font-bold text-slate-900 tabular-nums text-sm">{formatCurrency(netWorth)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                {/* Official Sign-Off Footer */}
                <div className="pt-6 border-t-2 border-slate-900 flex items-end justify-between font-mono text-[9px] text-slate-500">
                    <div>
                        <span className="font-bold text-slate-900 block">Official Tax System Assurance</span>
                        <span>Audited electronic record generated for income tax filing.</span>
                    </div>
                    <div className="text-right border-t border-slate-900 pt-1 w-40">
                        <span className="font-bold text-slate-900 block uppercase">Taxpayer Signature</span>
                    </div>
                </div>
            </div>
        </div>
    );
}
