import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';
import { ArrowDown, ArrowRight, CheckCircle2, ShieldCheck, Smartphone } from 'lucide-react';
import CurrencyTooltip from '@/Components/Landing/CurrencyTooltip';
import DashboardMockup from '@/Components/Landing/DashboardMockup';
import PwaInstallButton from '@/Components/PwaInstallButton';
import { MotionFadeIn } from '@/Components/Motion/MotionPrimitives';

interface HeroSectionProps {
    auth: PageProps['auth'];
}

export default function HeroSection({ auth }: HeroSectionProps) {
    const SOURCE_TAGS = [
        'Bank Accounts',
        'BO Equities',
        'FDR & DPS',
        'bKash / Nagad',
        'Real Estate',
        'Personal Loans',
    ];

    return (
        <section className="pt-12 sm:pt-20 pb-20 lg:pb-28 border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-6 lg:px-12">
                <div className="space-y-12 sm:space-y-16">

                    {/* Headline & Value Proposition */}
                    <MotionFadeIn className="max-w-4xl space-y-6">
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-slate-300 bg-white text-slate-700 text-xs font-mono uppercase tracking-wider">
                            <span className="h-2 w-2 rounded-full bg-emerald-600 motion-safe:animate-pulse" />
                            Personal Wealth Command Center
                        </div>

                        <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-normal leading-[1.08] text-slate-900 tracking-tight">
                            Your money is complicated.<br />
                            <span className="italic text-slate-700">Understanding it shouldn't be.</span>
                        </h1>

                        <p className="text-base sm:text-xl text-slate-600 leading-relaxed max-w-2xl font-normal">
                            ZoraFund brings your accounts, investments, assets, liabilities, income, and spending together so you can understand your complete financial position with absolute clarity.
                        </p>

                        {/* Standardized CTA Buttons */}
                        <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
                            <Link
                                href={auth.user ? route('dashboard') : route('register')}
                                className="btn-editorial-primary w-full sm:w-auto"
                            >
                                <span>{auth.user ? 'Open Dashboard' : 'Get Started Free'}</span>
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                            <a
                                href="#net-worth"
                                className="btn-editorial-outline w-full sm:w-auto"
                            >
                                <span>See How It Works</span>
                                <ArrowDown className="h-3.5 w-3.5 text-slate-500" />
                            </a>
                            <a
                                href="https://github.com/saroven/ZoraFund/releases/latest/download/zorafund.apk"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-editorial-outline w-full sm:w-auto"
                            >
                                <Smartphone className="h-4 w-4 text-slate-600" />
                                <span>Android App (.apk)</span>
                            </a>
                            <PwaInstallButton />
                        </div>

                        {/* Trust & Privacy Micro-Copy */}
                        <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 pt-1 text-xs font-mono text-slate-500">
                            <span className="inline-flex items-center gap-1.5 text-emerald-800 font-medium">
                                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                                100% Private & Self-Directed
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />
                                Zero Bank Credentials Required
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-slate-400" />
                                Free To Start
                            </span>
                        </div>
                    </MotionFadeIn>

                    {/* 6 Scattered Sources Converging Visually into One Balance Sheet */}
                    <div className="space-y-0 pt-4">
                        {/* 6 Source Tags */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pb-4">
                            {SOURCE_TAGS.map((tag) => (
                                <div
                                    key={tag}
                                    className="text-center text-xs font-mono text-slate-700 border border-slate-300 py-2 px-2 bg-white shadow-2xs truncate"
                                    title={tag}
                                >
                                    {tag}
                                </div>
                            ))}
                        </div>

                        {/* Mobile Convergence Indicator */}
                        <div className="sm:hidden flex flex-col items-center py-2 text-slate-400" aria-hidden="true">
                            <div className="h-6 w-px border-l border-dashed border-slate-400" />
                            <ArrowDown className="h-3.5 w-3.5 -mt-0.5 text-slate-500" />
                        </div>

                        {/* 6 Responsive SVG Convergence Paths (Desktop/Tablet) */}
                        <div className="hidden sm:block">
                            <svg
                                className="w-full h-10 overflow-visible"
                                viewBox="0 0 800 40"
                                preserveAspectRatio="xMidYMid meet"
                                aria-hidden="true"
                            >
                                <path d="M65,0 L400,40" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                <path d="M200,0 L400,40" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                <path d="M335,0 L400,40" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                <path d="M465,0 L400,40" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                <path d="M600,0 L400,40" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                <path d="M735,0 L400,40" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                            </svg>
                        </div>

                        {/* Consolidated Master Net Worth Display Card */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-8 lg:p-14 shadow-sm">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">

                                {/* Left: Consolidated Net Worth & Sparkline */}
                                <div className="lg:col-span-7 space-y-6">
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                                Consolidated Net Worth
                                            </span>
                                            <CurrencyTooltip
                                                bdtAmount="৳ 24,86,500"
                                                lakhsAmount="৳ 24.86L"
                                                label="Net Worth Breakdown"
                                            />
                                        </div>
                                        <div className="text-4xl sm:text-6xl lg:text-7xl font-mono font-bold tracking-tight text-slate-900 tabular-nums">
                                            ৳ 24,86,500
                                        </div>
                                    </div>

                                    {/* Data-bearing Sparkline */}
                                    <div className="pt-2 space-y-3">
                                        <div className="w-full aspect-[500/50] max-h-16">
                                            <svg
                                                className="w-full h-full overflow-visible"
                                                viewBox="0 0 500 50"
                                                preserveAspectRatio="xMidYMid meet"
                                                role="img"
                                                aria-label="12-month net worth trajectory sparkline showing continuous growth from 21.44 Lakh to 24.86 Lakh BDT"
                                            >
                                                <line x1="0" y1="25" x2="500" y2="25" stroke="#f1f5f9" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                                                <path
                                                    d="M0 45 L60 42 L120 40 L180 32 L240 35 L300 24 L360 26 L420 16 L480 12 L500 4"
                                                    fill="none"
                                                    stroke="#0f172a"
                                                    strokeWidth="3"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    vectorEffect="non-scaling-stroke"
                                                />
                                                <circle cx="500" cy="4" r="5" fill="#059669" />
                                            </svg>
                                        </div>
                                        <div className="flex justify-between text-xs font-mono text-slate-600 pt-2 border-t border-slate-100">
                                            <span>12-Month Progression</span>
                                            <span className="text-emerald-800 font-bold">+৳ 3,42,000 (+15.9%)</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Right: Assets, Liabilities & Cashflow Breakdown */}
                                <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l-2 border-slate-200 pt-8 lg:pt-0 lg:pl-10 space-y-6">
                                    <div className="space-y-1">
                                        <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                            Total Assets
                                        </span>
                                        <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900 tabular-nums">
                                            ৳ 32,40,000
                                        </div>
                                        <p className="text-xs text-slate-500 font-sans">Bank balances, FDRs, BO stocks, real estate</p>
                                    </div>

                                    <div className="space-y-1 border-t border-slate-100 pt-4">
                                        <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                            Total Liabilities
                                        </span>
                                        <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-700 tabular-nums">
                                            ৳ 7,53,500
                                        </div>
                                        <p className="text-xs text-slate-500 font-sans">Home mortgage, auto loans, credit cards</p>
                                    </div>

                                    <div className="space-y-1 border-t border-slate-100 pt-4">
                                        <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                            Monthly Net Cashflow
                                        </span>
                                        <div className="text-xl font-mono font-bold text-emerald-800 tabular-nums">
                                            +৳ 82,400 / month
                                        </div>
                                    </div>
                                </div>

                            </div>
                        </div>
                    </div>

                    {/* High-Fidelity Product UI Preview Frame */}
                    <div className="pt-8 space-y-4">
                        <div className="text-center space-y-1">
                            <span className="text-xs font-mono font-bold text-emerald-800 uppercase tracking-widest block">
                                Real-World Interface Telemetry
                            </span>
                            <h2 className="font-serif text-2xl sm:text-3xl text-slate-900">
                                Experience the ZoraFund Command Center
                            </h2>
                        </div>
                        <DashboardMockup />
                    </div>

                </div>
            </div>
        </section>
    );
}
