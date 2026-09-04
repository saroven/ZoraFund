import { useScrollReveal } from '@/hooks/useScrollReveal';

export default function PhilosophySection() {
    const { ref, isVisible } = useScrollReveal();
    const ASSET_CLASSES = [
        'Bangladeshi Taka (৳ BDT) Ledgers',
        'FDR & DPS Fixed Schemes',
        'BO Stock Accounts (DSE / CSE)',
        'Sanchayapatra & National Savings',
        'Property & Physical Real Estate',
        'Bank Loans, Mortgages & Cards',
        'bKash, Nagad & Cash Reserves',
        'Gold & Alternative Holdings',
    ];

    return (
        <section
            ref={ref}
            className={`py-20 sm:py-28 lg:py-32 border-b border-slate-200 bg-white transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
        >
            <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">

                {/* Editorial Quote */}
                <div className="max-w-4xl mx-auto text-center space-y-6">
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-700 block">
                        Our Philosophy
                    </span>
                    <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-slate-900 leading-[1.12] tracking-tight">
                        Less financial noise.<br />
                        <span className="italic text-slate-700">More financial clarity.</span>
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
                        Wealth is not about frantic daily trading or micro-managing pocket change. It is about understanding what you own, what you owe, and how your capital compounds over time.
                    </p>
                </div>

                {/* Localized Asset Classes Container */}
                <div className="pt-10 border-t border-slate-200">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                        <div className="lg:col-span-4 space-y-2">
                            <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700 block">
                                Deep Asset Class Coverage
                            </span>
                            <h3 className="font-serif text-2xl font-normal text-slate-900">
                                Built for real financial lives.
                            </h3>
                            <p className="text-sm text-slate-600 font-sans">
                                Native support for Bangladeshi wealth schemes, local banking channels, and domestic investments.
                            </p>
                        </div>

                        <div className="lg:col-span-8 flex flex-wrap gap-2.5">
                            {ASSET_CLASSES.map((asset) => (
                                <span
                                    key={asset}
                                    className="text-xs font-mono text-slate-800 border border-slate-300 px-3.5 py-2 bg-background shadow-2xs"
                                >
                                    {asset}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </section>
    );
}
