import { Lightbulb, TrendingUp, ShieldAlert } from 'lucide-react';
import { useScrollReveal } from '@/hooks/useScrollReveal';

export default function IntelligenceSection() {
    const { ref, isVisible } = useScrollReveal();

    return (
        <section
            id="intelligence"
            ref={ref}
            className={`py-20 sm:py-28 lg:py-32 border-b border-slate-200 bg-white transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
        >
            <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">

                {/* Section Header */}
                <div className="max-w-3xl space-y-4">
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-800 block">
                        Automated Insights Engine
                    </span>
                    <h2 className="font-serif text-3xl sm:text-5xl font-normal text-slate-900 leading-tight">
                        Numbers are useful.<br />
                        <span className="italic text-slate-700">Context is actionable.</span>
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
                        Raw balances tell you where you are. ZoraFund's intelligence engine analyzes spending velocity, asset efficiency, and savings capacity to show you where you're headed.
                    </p>
                </div>

                {/* Intelligence Cards Container */}
                <div className="rounded-2xl border border-slate-200 p-4 sm:p-10 lg:p-12 space-y-10 shadow-xs bg-white">

                    {/* Primary Insight Highlight */}
                    <div className="space-y-4 border-b border-slate-200 pb-8">
                        <div className="flex items-center gap-2">
                            <span className="p-1.5 bg-emerald-100 text-emerald-800 rounded-xs">
                                <Lightbulb className="h-4 w-4" />
                            </span>
                            <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-800">
                                Primary Efficiency Insight
                            </span>
                        </div>
                        <h3 className="font-serif text-2xl sm:text-4xl text-slate-900 leading-tight">
                            "Your monthly savings rate increased from 21% to 28%."
                        </h3>
                        <p className="text-base text-slate-600 max-w-2xl font-normal">
                            Reduced discretionary spending combined with consistent fixed-income DPS interest resulted in an extra ৳ 42,400 monthly capital retention.
                        </p>
                    </div>

                    {/* Secondary Insights Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
                        <div className="p-5 sm:p-6 border border-slate-200 space-y-3 bg-background">
                            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
                                <span className="text-xs font-mono font-bold text-slate-700 uppercase">
                                    Investment Efficiency
                                </span>
                                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5">
                                    <TrendingUp className="h-3 w-3" />
                                    +64% Growth Contribution
                                </span>
                            </div>
                            <p className="text-base font-semibold text-slate-900 leading-relaxed font-sans">
                                "Investment growth contributed 64% of this month's net-worth increase, outpacing active monthly salary savings."
                            </p>
                        </div>

                        <div className="p-5 sm:p-6 border border-slate-200 space-y-3 bg-background">
                            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2">
                                <span className="text-xs font-mono font-bold text-slate-700 uppercase">
                                    Debt & Spending Bounds
                                </span>
                                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-slate-700 bg-slate-200 px-2 py-0.5">
                                    <ShieldAlert className="h-3 w-3" />
                                    31% Fixed Ratio
                                </span>
                            </div>
                            <p className="text-base font-semibold text-slate-900 leading-relaxed font-sans">
                                "Housing and utility costs represent 31% of total monthly spending, maintaining stable debt service coverage."
                            </p>
                        </div>
                    </div>

                </div>

            </div>
        </section>
    );
}
