import { formatBDT } from '@/lib/formatters';
import { useScrollReveal } from '@/hooks/useScrollReveal';

export default function InvestmentsSection() {
    const { ref, isVisible } = useScrollReveal();
    const ASSET_ITEMS = [
        { name: 'BO Account Equities (DSE / CSE Stocks)', amount: 840000, share: '46.1%' },
        { name: 'Bank FDR & Fixed DPS Schemes', amount: 500000, share: '27.5%' },
        { name: 'Sanchayapatra & Corporate Bonds', amount: 250000, share: '13.7%' },
        { name: 'Mutual Funds & Unit Trusts', amount: 180000, share: '9.9%' },
        { name: 'Physical Gold & Alternative Reserves', amount: 50000, share: '2.8%' },
    ];

    return (
        <section
            id="investments"
            ref={ref}
            className={`py-20 sm:py-28 lg:py-32 border-b border-slate-200 transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
        >
            <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-12">

                {/* Section Header */}
                <div className="max-w-3xl space-y-4">
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-700 block">
                        Portfolio Architecture
                    </span>
                    <h2 className="font-serif text-3xl sm:text-5xl font-normal text-slate-900 leading-tight">
                        See your investments as part of your total wealth.
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
                        Your investments aren't an isolated day-trading screen. They are a core capital engine powering your long-term independence.
                    </p>
                </div>

                {/* Editorial Ledger */}
                <div className="space-y-8 bg-white border border-slate-200 p-4 sm:p-8 lg:p-10 shadow-2xs">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-slate-900 pb-6">
                        <div>
                            <span className="text-xs font-mono font-bold text-slate-700 uppercase tracking-widest">
                                Total Tracked Investment Portfolio
                            </span>
                            <div className="text-3xl sm:text-4xl font-mono font-bold text-slate-900 tabular-nums mt-1">
                                ৳ 18,20,000
                            </div>
                        </div>
                        <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5">
                            +12.8% Annualized Growth Rate
                        </span>
                    </div>

                    {/* Table Ledger Rows */}
                    <div className="divide-y divide-slate-200">
                        {ASSET_ITEMS.map((item, idx) => (
                            <div key={idx} className="py-4 space-y-2">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-sm">
                                    <span className="font-medium text-slate-900">{item.name}</span>
                                    <div className="flex items-center justify-between sm:justify-end gap-4 sm:gap-6 font-mono text-xs w-full sm:w-auto">
                                        <span className="text-slate-700 sm:w-12 sm:text-right">{item.share}</span>
                                        <span className="font-bold text-slate-900 text-sm tabular-nums sm:w-28 text-right">
                                            {formatBDT(item.amount)}
                                        </span>
                                    </div>
                                </div>
                                {/* Micro visual allocation bar */}
                                <div className="w-full bg-slate-100 h-1.5 rounded-xs overflow-hidden">
                                    <div
                                        className="bg-slate-800 h-full rounded-xs transition-all duration-500"
                                        style={{ width: item.share }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

            </div>
        </section>
    );
}
