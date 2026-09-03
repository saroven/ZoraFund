import { PageProps } from '@/types';
import { Head, Link } from '@inertiajs/react';
import {
    ShieldCheck,
    TrendingUp,
    Wallet,
    ArrowUpRight,
    Lock,
    Zap,
    CheckCircle2,
    ArrowRight,
    PieChart as PieChartIcon,
    Target,
    BarChart3,
    Smartphone,
    Building2,
    CreditCard,
    DollarSign,
    ChevronRight,
    Star
} from 'lucide-react';
import { useState } from 'react';

export default function Welcome({
    auth,
}: PageProps) {
    const [monthlySavings, setMonthlySavings] = useState(25000);
    const [years, setYears] = useState(5);
    const estimatedWealth = Math.round(monthlySavings * 12 * years * 1.085); // 8.5% avg returns

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val);
    };

    return (
        <>
            <Head title="ZoraFund - Personal Wealth & Net Position Command Center" />

            <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-indigo-500/20 selection:text-indigo-400 overflow-x-hidden">
                {/* Background Ambient Glow Effects */}
                <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-gradient-to-b from-indigo-600/15 via-purple-600/5 to-transparent blur-3xl pointer-events-none" />
                <div className="fixed bottom-0 right-0 w-[600px] h-[600px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

                {/* Top Navigation */}
                <header className="sticky top-0 z-50 backdrop-blur-md bg-slate-950/80 border-b border-slate-800/60">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                        <Link href="/" className="flex items-center gap-3 group">
                            <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white font-black text-xl shadow-lg group-hover:scale-105 transition-transform">
                                Z
                            </div>
                            <div>
                                <span className="text-lg font-black tracking-tight text-white block">ZoraFund</span>
                                <span className="text-[10px] font-semibold text-indigo-400 tracking-wider uppercase block">Personal Treasury</span>
                            </div>
                        </Link>

                        <nav className="hidden md:flex items-center gap-8 text-xs font-semibold text-slate-300">
                            <a href="#features" className="hover:text-white transition-colors">Features</a>
                            <a href="#ecosystem" className="hover:text-white transition-colors">Zora Ecosystem</a>
                            <a href="#calculator" className="hover:text-white transition-colors">Wealth Calculator</a>
                            <a href="#security" className="hover:text-white transition-colors">Security</a>
                        </nav>

                        <div className="flex items-center gap-4">
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md hover:shadow-indigo-500/20 active:scale-95 flex items-center gap-2"
                                >
                                    <span>Open Dashboard</span>
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="text-xs font-bold text-slate-300 hover:text-white transition-colors px-3 py-2"
                                    >
                                        Sign In
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all shadow-md hover:shadow-indigo-500/20 active:scale-95 flex items-center gap-2"
                                    >
                                        <span>Start Free</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* Hero Section */}
                <section className="relative pt-16 pb-24 lg:pt-24 lg:pb-32 overflow-hidden">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
                        {/* Pill Badge */}
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-slate-300 text-xs font-semibold shadow-inner">
                            <span className="flex h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
                            <span className="text-indigo-400 font-bold">2026 Next-Gen Release</span>
                            <span className="text-slate-500">•</span>
                            <span>Multi-Account Net Position OS</span>
                        </div>

                        {/* Main Headline */}
                        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-none max-w-4xl mx-auto">
                            Master Your Complete Net Worth & Cashflow Velocity.
                        </h1>

                        {/* Subtitle */}
                        <p className="text-base sm:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed font-normal">
                            Consolidate bank ledgers, bKash, Nagad, credit cards, and cash holdings into one encrypted personal wealth command center.
                        </p>

                        {/* CTA Buttons */}
                        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                            <Link
                                href={auth.user ? route('dashboard') : route('register')}
                                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-sm transition-all shadow-xl shadow-indigo-600/25 active:scale-95 flex items-center justify-center gap-2"
                            >
                                <span>Get Started Free</span>
                                <ArrowRight className="h-4 w-4" />
                            </Link>

                            <a
                                href="#features"
                                className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 font-bold text-sm transition-all flex items-center justify-center gap-2"
                            >
                                <span>Explore Interactive Features</span>
                                <ChevronRight className="h-4 w-4" />
                            </a>
                        </div>

                        {/* Hero Live Preview Glass Card */}
                        <div className="pt-12 max-w-5xl mx-auto">
                            <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-indigo-950/50 backdrop-blur-xl text-left space-y-6">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
                                    <div className="flex items-center gap-3">
                                        <div className="h-12 w-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center font-bold">
                                            <TrendingUp className="h-6 w-6" />
                                        </div>
                                        <div>
                                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Total Consolidated Net Worth</span>
                                            <span className="text-2xl sm:text-3xl font-black text-white tabular-nums font-sans">৳ 5,420,000</span>
                                        </div>
                                    </div>
                                    <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold flex items-center gap-1.5 self-start sm:self-auto">
                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                        +18.4% YTD Growth
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
                                    <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
                                        <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Commercial Banks</span>
                                        <span className="text-base sm:text-lg font-bold text-white tabular-nums font-sans">৳ 2,850,000</span>
                                    </div>
                                    <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
                                        <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Mobile Wallets</span>
                                        <span className="text-base sm:text-lg font-bold text-white tabular-nums font-sans">৳ 720,000</span>
                                    </div>
                                    <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
                                        <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Savings Goals</span>
                                        <span className="text-base sm:text-lg font-bold text-emerald-400 tabular-nums font-sans">৳ 1,450,000</span>
                                    </div>
                                    <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80">
                                        <span className="text-slate-500 text-[10px] font-bold uppercase tracking-wider block">Active Cashflow</span>
                                        <span className="text-base sm:text-lg font-bold text-indigo-400 tabular-nums font-sans">+ ৳ 145,000/mo</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Features Section */}
                <section id="features" className="py-24 bg-slate-900/50 border-y border-slate-800/60">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
                        <div className="text-center space-y-3 max-w-2xl mx-auto">
                            <span className="text-indigo-400 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20">
                                Precision Capabilities
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                                Built for Complete Financial Independence.
                            </h2>
                            <p className="text-sm text-slate-400">
                                Everything you need to manage your personal finances with institution-grade security and modern clarity.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                            {/* Feature 1 */}
                            <div className="bg-slate-950 border border-slate-800 p-8 rounded-3xl space-y-4 hover:border-indigo-500/40 transition-colors group">
                                <div className="h-12 w-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                                    <Wallet className="h-6 w-6" />
                                </div>
                                <h3 className="text-lg font-bold text-white tracking-tight">Multi-Account Consolidation</h3>
                                <p className="text-xs text-slate-400 leading-relaxed">
                                    Connect and manage all your accounts in one place—Commercial Banks, bKash, Nagad, Credit Cards, and Cash holdings.
                                </p>
                            </div>

                            {/* Feature 2 */}
                            <div className="bg-slate-950 border border-slate-800 p-8 rounded-3xl space-y-4 hover:border-emerald-500/40 transition-colors group">
                                <div className="h-12 w-12 rounded-2xl bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                                    <BarChart3 className="h-6 w-6" />
                                </div>
                                <h3 className="text-lg font-bold text-white tracking-tight">Cashflow & Intelligence Reports</h3>
                                <p className="text-xs text-slate-400 leading-relaxed">
                                    Analyze monthly income vs. expense trends, custom category distributions, and generate instant downloadable CSV audits.
                                </p>
                            </div>

                            {/* Feature 3 */}
                            <div className="bg-slate-950 border border-slate-800 p-8 rounded-3xl space-y-4 hover:border-indigo-500/40 transition-colors group">
                                <div className="h-12 w-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 flex items-center justify-center font-bold group-hover:scale-110 transition-transform">
                                    <Target className="h-6 w-6" />
                                </div>
                                <h3 className="text-lg font-bold text-white tracking-tight">Savings & Milestone Goals</h3>
                                <p className="text-xs text-slate-400 leading-relaxed">
                                    Set targets for emergency funds, major purchases, or investments. Track progress rings and target deadline countdowns.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Wealth Calculator Section */}
                <section id="calculator" className="py-24">
                    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                        <div className="text-center space-y-3">
                            <span className="text-emerald-400 text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20">
                                Interactive Calculator
                            </span>
                            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
                                Project Your Wealth Accumulation
                            </h2>
                            <p className="text-sm text-slate-400">
                                Estimate your 5-year net worth trajectory based on consistent monthly savings.
                            </p>
                        </div>

                        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl space-y-8">
                            <div className="space-y-6">
                                <div>
                                    <div className="flex justify-between items-center text-xs font-bold mb-2">
                                        <span className="text-slate-300">Monthly Savings Contribution</span>
                                        <span className="text-indigo-400 text-base font-black tabular-nums font-sans">{formatCurrency(monthlySavings)}</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="5000"
                                        max="200000"
                                        step="5000"
                                        value={monthlySavings}
                                        onChange={(e) => setMonthlySavings(Number(e.target.value))}
                                        className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                    />
                                </div>

                                <div>
                                    <div className="flex justify-between items-center text-xs font-bold mb-2">
                                        <span className="text-slate-300">Time Horizon</span>
                                        <span className="text-indigo-400 text-base font-black tabular-nums font-sans">{years} Years</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="1"
                                        max="20"
                                        step="1"
                                        value={years}
                                        onChange={(e) => setYears(Number(e.target.value))}
                                        className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                                    />
                                </div>
                            </div>

                            <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-950 via-slate-900 to-slate-950 border border-indigo-500/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
                                <div>
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Estimated Wealth Trajectory</span>
                                    <span className="text-3xl font-black text-emerald-400 tabular-nums font-sans">{formatCurrency(estimatedWealth)}</span>
                                </div>
                                <Link
                                    href={route('register')}
                                    className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition-all shadow-md active:scale-95 cursor-pointer shrink-0"
                                >
                                    Start Building Now
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Zora Ecosystem Banner */}
                <section id="ecosystem" className="py-16 bg-slate-900/60 border-t border-slate-800/60">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8">
                        <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                            Part of the Zora Fintech Ecosystem
                        </p>

                        <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-bold text-slate-300">
                            <div className="px-6 py-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-indigo-500" />
                                <span>zorabill.app</span>
                                <span className="text-slate-500 font-normal">(Invoicing & Billing)</span>
                            </div>
                            <div className="px-6 py-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                                <span>zoratill.com</span>
                                <span className="text-slate-500 font-normal">(POS & Cash Registers)</span>
                            </div>
                            <div className="px-6 py-3 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 flex items-center gap-2">
                                <span className="h-2 w-2 rounded-full bg-indigo-400" />
                                <span>zorafund.app</span>
                                <span className="text-indigo-400 font-normal">(Personal Wealth)</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="py-12 border-t border-slate-800 text-xs text-slate-500">
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-lg bg-indigo-600 text-white font-black text-xs flex items-center justify-center">Z</div>
                            <span className="font-bold text-slate-300">ZoraFund</span>
                            <span>&copy; {new Date().getFullYear()} All rights reserved.</span>
                        </div>

                        <div className="flex items-center gap-6">
                            <Link href={route('login')} className="hover:text-white transition-colors">Sign In</Link>
                            <Link href={route('register')} className="hover:text-white transition-colors">Register</Link>
                            <span className="hover:text-white transition-colors cursor-pointer">Security</span>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
