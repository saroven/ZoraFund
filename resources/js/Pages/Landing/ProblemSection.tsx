import { useScrollReveal } from '@/hooks/useScrollReveal';

export default function ProblemSection() {
    const { ref, isVisible } = useScrollReveal();
    const SCATTERED_SOURCES = [
        'Bank Accounts (3 Institutions)',
        'BO Stock Accounts',
        'FDR & DPS Fixed Savings',
        'Real Estate & Property',
        'Personal Loans & Mortgages',
        'Credit Card Debts',
        'Physical Cash Reserves',
        'Mobile Money (bKash/Nagad)',
        'Monthly Outflow Logs',
        'Fixed Income & Bonds',
    ];

    return (
        <section
            ref={ref}
            className={`py-20 sm:py-28 lg:py-32 border-b border-slate-200 bg-white transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
        >
            <div className="max-w-7xl mx-auto px-6 lg:px-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">

                    <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-28">
                        <div className="inline-flex items-center gap-2 px-3 py-1 border border-slate-300 bg-background text-slate-700 text-xs font-mono uppercase tracking-wider">
                            The Fragmentation Problem
                        </div>

                        <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-slate-900 leading-tight">
                            Your financial life is scattered across ten different places.
                        </h2>
                        <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
                            Most people manage wealth across separate bank portals, stock brokerages, paper statements, spreadsheets, and mental estimates. No single source of truth exists.
                        </p>
                    </div>

                    <div className="lg:col-span-7 space-y-10">
                        {/* 10 Source Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-mono text-slate-800">
                            {SCATTERED_SOURCES.map((source, idx) => (
                                <div
                                    key={source}
                                    className="p-3.5 border-l-2 border-slate-400 bg-background flex items-center justify-between shadow-2xs hover:border-slate-900 transition-colors"
                                >
                                    <span>{source}</span>
                                    <span className="text-[11px] text-slate-600 font-sans">{String(idx + 1).padStart(2, '0')}</span>
                                </div>
                            ))}
                        </div>

                        {/* Transformation Banner */}
                        <div className="pt-8 border-t-2 border-slate-900 space-y-4">
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-800 block">
                                The ZoraFund Transformation
                            </span>
                            <h3 className="font-serif text-2xl sm:text-3xl font-normal text-slate-900">
                                One clear, consolidated financial ledger.
                            </h3>
                            <p className="text-base text-slate-600 leading-relaxed font-normal">
                                ZoraFund unifies these disparate financial streams into one accurate, real-time balance sheet. You always know your exact net worth, asset allocation, and liquidity cushion.
                            </p>
                        </div>
                    </div>

                </div>
            </div>
        </section>
    );
}
