import { ArrowUpRight } from 'lucide-react';
import { formatLakhs } from '@/lib/formatters';
import CurrencyTooltip from '@/Components/Landing/CurrencyTooltip';
import { useScrollReveal } from '@/hooks/useScrollReveal';

export default function NetWorthSection() {
    const { ref, isVisible } = useScrollReveal();

    const QUARTERLY_MILESTONES = [
        { period: 'Q1 2025', val: 1650000, isCurrent: false },
        { period: 'Q2 2025', val: 1800000, isCurrent: false },
        { period: 'Q3 2025', val: 2020000, isCurrent: false },
        { period: 'Q4 2025', val: 2180000, isCurrent: false },
        { period: 'Q1 2026', val: 2350000, isCurrent: false },
        { period: 'Current', val: 2486500, isCurrent: true },
    ];

    return (
        <section
            id="net-worth"
            ref={ref}
            className={`py-20 sm:py-28 lg:py-32 bg-slate-900 text-slate-50 transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
        >
            <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">

                {/* Section Header */}
                <div className="max-w-3xl space-y-4">
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-400 block">
                        Core Financial Formula
                    </span>
                    <h2 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-normal leading-tight">
                        Know what you actually own.
                    </h2>
                    <p className="text-base sm:text-lg text-slate-300 leading-relaxed font-normal">
                        Revenue is vanity. Cashflow is sanity. Net worth is reality. ZoraFund puts your true financial position front and center with zero guesswork.
                    </p>
                </div>

                <div className="space-y-12">

                    {/* Responsive Formula: Assets − Liabilities = Net Worth */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 items-center">

                        {/* Assets Card */}
                        <div className="md:col-span-4 p-6 sm:p-8 bg-slate-800/60 border border-slate-700/80 rounded-xs space-y-2">
                            <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-widest block">
                                Total Assets
                            </span>
                            <div className="text-3xl sm:text-4xl font-mono font-bold tabular-nums text-white">
                                ৳ 32,40,000
                            </div>
                            <p className="text-xs text-slate-300 font-sans">Properties, BO stocks, FDRs, bank balances</p>
                        </div>

                        {/* Minus Operator: Visible on both mobile and desktop */}
                        <div className="md:col-span-1 flex justify-center py-2 md:py-0">
                            <div className="h-9 w-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-mono text-xl font-bold text-slate-300" aria-label="minus">
                                −
                            </div>
                        </div>

                        {/* Liabilities Card */}
                        <div className="md:col-span-3 p-6 sm:p-8 bg-slate-800/60 border border-slate-700/80 rounded-xs space-y-2">
                            <span className="text-xs font-mono font-bold text-slate-300 uppercase tracking-widest block">
                                Total Liabilities
                            </span>
                            <div className="text-3xl sm:text-4xl font-mono font-bold text-slate-200 tabular-nums">
                                ৳ 7,53,500
                            </div>
                            <p className="text-xs text-slate-300 font-sans">Bank loans, car loans & credit cards</p>
                        </div>

                        {/* Equals Operator: Visible on both mobile and desktop */}
                        <div className="md:col-span-1 flex justify-center py-2 md:py-0">
                            <div className="h-9 w-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-mono text-xl font-bold text-slate-300" aria-label="equals">
                                =
                            </div>
                        </div>

                        {/* Net Worth Result Card */}
                        <div className="md:col-span-3 p-6 sm:p-8 bg-emerald-950/40 border-2 border-emerald-500 rounded-xs space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-mono font-extrabold text-emerald-400 uppercase tracking-widest block">
                                    True Net Worth
                                </span>
                                <CurrencyTooltip
                                    bdtAmount="৳ 24,86,500"
                                    lakhsAmount="৳ 24.86L"
                                    label="Consolidated Net Worth"
                                />
                            </div>
                            <div className="text-3xl sm:text-4xl font-mono font-black tabular-nums text-emerald-300">
                                ৳ 24,86,500
                            </div>
                            <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-emerald-400 pt-1">
                                <ArrowUpRight className="h-3.5 w-3.5" />
                                <span>+15.9% Year-over-Year</span>
                            </div>
                        </div>

                    </div>

                    {/* Net Worth Progression Timeline Chart */}
                    <div className="pt-8 border-t border-slate-800 space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <h3 className="text-lg font-serif font-bold text-slate-100">
                                Net Worth Growth Trajectory
                            </h3>
                            <span className="text-xs font-mono text-slate-300">
                                6-Quarter Historical Trend (in Lakhs BDT)
                            </span>
                        </div>

                        {/* Data-bearing Area Chart with responsive container */}
                        <div className="w-full aspect-[800/200] max-h-64 pt-4">
                            <svg
                                className="w-full h-full overflow-visible"
                                viewBox="0 0 800 200"
                                preserveAspectRatio="xMidYMid meet"
                                role="img"
                                aria-label="Quarterly net worth chart progressing from Q1 2025 at 16.5 Lakhs BDT to Present at 24.86 Lakhs BDT"
                            >
                                <line x1="0" y1="0" x2="800" y2="0" stroke="rgba(255,255,255,0.15)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                                <line x1="0" y1="50" x2="800" y2="50" stroke="rgba(255,255,255,0.08)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                                <line x1="0" y1="100" x2="800" y2="100" stroke="rgba(255,255,255,0.08)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                                <line x1="0" y1="150" x2="800" y2="150" stroke="rgba(255,255,255,0.08)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                                <line x1="0" y1="200" x2="800" y2="200" stroke="rgba(255,255,255,0.15)" strokeWidth="1" vectorEffect="non-scaling-stroke" />

                                <defs>
                                    <linearGradient id="netWorthGrad" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="0%" stopColor="#34d399" stopOpacity="0.25" />
                                        <stop offset="100%" stopColor="#34d399" stopOpacity="0.0" />
                                    </linearGradient>
                                </defs>
                                <path
                                    d="M 0,180 L 160,165 L 320,130 L 480,110 L 640,65 L 800,25 L 800,200 L 0,200 Z"
                                    fill="url(#netWorthGrad)"
                                />

                                <path
                                    d="M 0,180 L 160,165 L 320,130 L 480,110 L 640,65 L 800,25"
                                    fill="none"
                                    stroke="#6ee7b7"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    vectorEffect="non-scaling-stroke"
                                />

                                <circle cx="0" cy="180" r="4" fill="#6ee7b7" />
                                <circle cx="160" cy="165" r="4" fill="#6ee7b7" />
                                <circle cx="320" cy="130" r="4" fill="#6ee7b7" />
                                <circle cx="480" cy="110" r="4" fill="#6ee7b7" />
                                <circle cx="640" cy="65" r="4" fill="#6ee7b7" />
                                <circle cx="800" cy="25" r="6" fill="#34d399" />
                            </svg>
                        </div>

                        {/* Quarterly Milestone Badges with formatLakhs */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs font-mono text-slate-300 pt-3 border-t border-slate-800">
                            {QUARTERLY_MILESTONES.map((item, idx) => (
                                <div
                                    key={idx}
                                    className={`p-2.5 rounded-xs ${
                                        item.isCurrent
                                            ? 'bg-emerald-950/60 border border-emerald-500/50'
                                            : 'bg-slate-800/40'
                                    }`}
                                >
                                    <span className={`${item.isCurrent ? 'text-emerald-400 font-bold' : 'text-slate-400'} block`}>
                                        {item.period}
                                    </span>
                                    <strong className={`${item.isCurrent ? 'text-emerald-300' : 'text-white'} text-sm`}>
                                        {formatLakhs(item.val)}
                                    </strong>
                                </div>
                            ))}
                        </div>
                    </div>

                </div>

            </div>
        </section>
    );
}
