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
    const { currency, format } = useCurrency();
    return (
        <div className="min-h-screen bg-white text-slate-900 print:text-black font-sans p-4 sm:p-8 print:p-0">
            <Head title={`Tax Certificate${user?.name ? ` - ${user.name}` : ''} (${taxYear})`} />
            <PrintStyles />

            {/* Print Controls Action Bar */}
            <PrintControlBar
                title="Official Tax Valuation & Income Certificate"
                actionLabel="Print / Save Tax PDF"
            />

            {/* Tax Certificate Document Container */}
            <div className="max-w-4xl mx-auto border-2 border-slate-900 p-6 sm:p-8 print:border-none print:p-0 space-y-6">
                {/* Official Letterhead Header */}
                <div className="flex flex-col sm:flex-row items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
                    <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">OFFICIAL WEALTH AUDIT STATEMENT</span>
                        <h1 className="font-serif text-2xl print-title font-bold text-slate-900 tracking-tight">Income Tax Valuation Certificate</h1>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">Assessment Year: {taxYear} • Issued: {certificateDate}</p>
                    </div>
                    <div className="sm:text-right font-mono text-[10px]">
                        <span className="font-bold text-slate-900 block font-serif text-base">ZORAFUND CERTIFIED</span>
                        <span className="text-slate-600 block">Taxpayer: {user?.name || 'Account Holder'}</span>
                        {user?.email && <span className="text-slate-500 block">{user.email}</span>}
                    </div>
                </div>

                {/* Declaration Block */}
                <div className="p-3 border border-slate-900 bg-background font-mono text-[10px] space-y-1 print-card">
                    <span className="font-bold uppercase text-slate-900 block">TO WHOM IT MAY CONCERN</span>
                    <p className="text-slate-700 leading-normal">
                        This is to certify that the financial position, income streams, and total net assets for taxpayer <strong className="text-slate-900">{user?.name || 'Account Holder'}</strong> for the assessment period <strong className="text-slate-900">{taxYear}</strong> have been recorded in the audited ZoraFund Personal Wealth Management System as follows:
                    </p>
                </div>

                {/* Section 1: Income & Expenditure Valuation */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm print-section font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        1. Taxable Income & Outflow Valuation
                    </h3>
                    <div className="overflow-x-auto print:overflow-visible">
                        <table className="w-full text-left border border-slate-300 print-table">
                            <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                                <tr>
                                    <th className="p-2">Financial Category</th>
                                    <th className="p-2 text-right">Annual Value ({currency})</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 text-[10px]">
                                <tr>
                                    <td className="p-2 font-serif font-bold text-slate-900 text-xs">Total Gross Inflows (Income / Yields)</td>
                                    <td className="p-2 text-right font-bold text-emerald-800 tabular-nums text-xs">{format(totalIncome)}</td>
                                </tr>
                                <tr>
                                    <td className="p-2 font-serif font-bold text-slate-900 text-xs">Total Annual Outflows (Expenses & Debits)</td>
                                    <td className="p-2 text-right font-bold text-slate-900 tabular-nums text-xs">{format(totalExpense)}</td>
                                </tr>
                                <tr className="bg-background font-bold">
                                    <td className="p-2 font-serif text-slate-900 text-xs">Net Taxable Surplus Inflow</td>
                                    <td className="p-2 text-right font-bold text-slate-900 tabular-nums text-xs">{format(totalIncome - totalExpense)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Section 2: Assessed Net Wealth Breakdown */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm print-section font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        2. Net Asset & Wealth Statement
                    </h3>
                    <div className="overflow-x-auto print:overflow-visible">
                        <table className="w-full text-left border border-slate-300 print-table">
                            <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                                <tr>
                                    <th className="p-2">Asset / Liability Category</th>
                                    <th className="p-2 text-right">Assessed Valuation ({currency})</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 text-[10px]">
                                <tr>
                                    <td className="p-2 font-serif font-bold text-slate-900 text-xs">Liquid Capital Holdings & Bank Deposits</td>
                                    <td className="p-2 text-right font-bold text-slate-900 tabular-nums text-xs">{format(liquidAssets)}</td>
                                </tr>
                                <tr>
                                    <td className="p-2 font-serif font-bold text-slate-900 text-xs">Total Outstanding Debts & Liabilities</td>
                                    <td className="p-2 text-right font-bold text-rose-800 tabular-nums text-xs">({format(totalLiabilities)})</td>
                                </tr>
                                <tr className="bg-background font-bold text-xs">
                                    <td className="p-2 font-serif text-slate-900">Total Net Assessed Wealth (IT-10B Equivalent)</td>
                                    <td className="p-2 text-right font-bold text-slate-900 tabular-nums text-sm">{format(netWorth)}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Signature Footer */}
                <PrintFooter
                    assuranceText="Audited electronic record generated for income tax filing directly from the Personal Wealth System."
                    signeeLabel="Taxpayer Signature"
                />
            </div>
        </div>
    );
}
