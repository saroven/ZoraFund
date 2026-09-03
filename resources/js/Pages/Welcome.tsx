import { PageProps } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight, Check, ChevronRight } from 'lucide-react';
import { useState } from 'react';

export default function Welcome({ auth }: PageProps) {
    const [selectedTab, setSelectedTab] = useState<'all' | 'liquid' | 'illiquid'>('all');

    const formatBDT = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val);
    };

    return (
        <>
            <Head title="ZoraFund — Personal Wealth & Net Position Command Center" />

            <div className="min-h-screen bg-[#FBFBFA] text-slate-900 font-sans antialiased selection:bg-slate-200 selection:text-slate-900">
                {/* Global Top Border Accent Line */}
                <div className="h-1 w-full bg-slate-900" />

                {/* Header Navigation */}
                <header className="border-b border-slate-200/80 bg-[#FBFBFA]/90 sticky top-0 z-50 backdrop-blur-xs">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 h-20 flex items-center justify-between">
                        <Link href="/" className="flex items-center gap-3 group">
                            <div className="h-8 w-8 bg-slate-900 text-white font-serif font-bold text-lg flex items-center justify-center rounded-xs tracking-tighter">
                                Z
                            </div>
                            <span className="font-serif text-xl font-bold tracking-tight text-slate-900">
                                ZoraFund
                            </span>
                        </Link>

                        <nav className="hidden md:flex items-center gap-10 text-xs font-semibold uppercase tracking-wider text-slate-600">
                            <a href="#philosophy" className="hover:text-slate-900 transition-colors">Philosophy</a>
                            <a href="#net-worth" className="hover:text-slate-900 transition-colors">Net Worth</a>
                            <a href="#cashflow" className="hover:text-slate-900 transition-colors">Cashflow</a>
                            <a href="#intelligence" className="hover:text-slate-900 transition-colors">Intelligence</a>
                        </nav>

                        <div className="flex items-center gap-4">
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-2"
                                >
                                    <span>Dashboard</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="text-xs font-semibold uppercase tracking-wider text-slate-600 hover:text-slate-900 px-3 py-2 transition-colors"
                                    >
                                        Sign In
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-2"
                                    >
                                        <span>Get Started</span>
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* HERO SECTION: Editorial Financial Composition */}
                <section className="pt-20 pb-24 border-b border-slate-200/80">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-start">
                            
                            {/* Left Column: Headlines & Editorial Copy */}
                            <div className="lg:col-span-6 space-y-8 pr-0 lg:pr-6">
                                <div className="space-y-4">
                                    <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-500 block">
                                        Personal Wealth Management
                                    </span>
                                    <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.08] text-slate-900 tracking-tight">
                                        Your money is complicated.<br />
                                        <span className="italic font-normal text-slate-700">Understanding it shouldn't be.</span>
                                    </h1>
                                </div>

                                <p className="text-base text-slate-600 leading-relaxed font-normal max-w-xl">
                                    ZoraFund brings your accounts, investments, assets, liabilities, income and spending together so you can understand your complete financial position.
                                </p>

                                <div className="flex flex-wrap items-center gap-4 pt-2">
                                    <Link
                                        href={auth.user ? route('dashboard') : route('register')}
                                        className="px-7 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider transition-colors inline-flex items-center gap-2.5"
                                    >
                                        <span>Get Started</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>

                                    <a
                                        href="#net-worth"
                                        className="px-7 py-3.5 border border-slate-300 hover:border-slate-900 text-slate-800 font-semibold text-xs uppercase tracking-wider transition-colors inline-flex items-center gap-2"
                                    >
                                        <span>Explore ZoraFund</span>
                                    </a>
                                </div>
                            </div>

                            {/* Right Column: Editorial Financial Instrument Composition */}
                            <div className="lg:col-span-6">
                                <div className="border border-slate-900 p-8 sm:p-10 bg-white space-y-8 shadow-xs">
                                    
                                    {/* Header Label */}
                                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                                        <span className="text-xs font-mono font-semibold uppercase tracking-widest text-slate-500">
                                            Consolidated Statement
                                        </span>
                                        <span className="text-xs font-mono font-bold text-slate-900">
                                            AS OF TODAY
                                        </span>
                                    </div>

                                    {/* Central Net Worth Number */}
                                    <div className="space-y-1">
                                        <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-400 block">
                                            Net Worth
                                        </span>
                                        <div className="text-4xl sm:text-5xl font-mono font-bold tracking-tight text-slate-900 tabular-nums">
                                            ৳ 24,86,500
                                        </div>
                                    </div>

                                    {/* Restrained Historical Line */}
                                    <div className="space-y-2 pt-2">
                                        <div className="h-16 w-full flex items-end">
                                            <svg className="w-full h-12 overflow-visible" viewBox="0 0 300 40" fill="none">
                                                {/* Grid lines */}
                                                <line x1="0" y1="0" x2="300" y2="0" stroke="#f1f5f9" strokeDasharray="2 2" />
                                                <line x1="0" y1="20" x2="300" y2="20" stroke="#f1f5f9" strokeDasharray="2 2" />
                                                <line x1="0" y1="40" x2="300" y2="40" stroke="#f1f5f9" strokeDasharray="2 2" />
                                                {/* Trendline */}
                                                <path
                                                    d="M0 32 L40 28 L80 30 L120 22 L160 25 L200 14 L240 16 L280 8 L300 4"
                                                    stroke="#0f172a"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                />
                                                {/* Endpoint dot */}
                                                <circle cx="300" cy="4" r="3" fill="#0f172a" />
                                            </svg>
                                        </div>
                                        <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase tracking-wider border-t border-slate-100 pt-2">
                                            <span>12 Months Ago</span>
                                            <span>Current Position (+18.4%)</span>
                                        </div>
                                    </div>

                                    {/* Surrounding Financial Indicators (Restrained Grid Lines) */}
                                    <div className="grid grid-cols-2 gap-x-8 gap-y-6 pt-6 border-t border-slate-200">
                                        <div className="border-l-2 border-slate-900 pl-4 py-0.5 space-y-1">
                                            <span className="text-[11px] font-mono font-medium text-slate-500 uppercase tracking-wider block">Total Assets</span>
                                            <span className="text-lg font-mono font-bold text-slate-900 tabular-nums block">৳ 32,40,000</span>
                                        </div>

                                        <div className="border-l-2 border-slate-300 pl-4 py-0.5 space-y-1">
                                            <span className="text-[11px] font-mono font-medium text-slate-500 uppercase tracking-wider block">Liabilities</span>
                                            <span className="text-lg font-mono font-bold text-slate-700 tabular-nums block">৳ 7,53,500</span>
                                        </div>

                                        <div className="border-l-2 border-emerald-700 pl-4 py-0.5 space-y-1">
                                            <span className="text-[11px] font-mono font-medium text-slate-500 uppercase tracking-wider block">Monthly Cashflow</span>
                                            <span className="text-lg font-mono font-bold text-emerald-800 tabular-nums block">+৳ 82,400</span>
                                        </div>

                                        <div className="border-l-2 border-slate-900 pl-4 py-0.5 space-y-1">
                                            <span className="text-[11px] font-mono font-medium text-slate-500 uppercase tracking-wider block">Investments</span>
                                            <span className="text-lg font-mono font-bold text-slate-900 tabular-nums block">৳ 18,20,000</span>
                                        </div>
                                    </div>

                                </div>
                            </div>

                        </div>
                    </div>
                </section>

                {/* SECTION 2: THE PROBLEM ("Your financial life is scattered") */}
                <section id="philosophy" className="py-24 border-b border-slate-200/80 bg-white">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
                        
                        <div className="max-w-3xl space-y-4">
                            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-slate-500">
                                Fragmented Records
                            </span>
                            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-slate-900 leading-tight">
                                Your financial life is scattered.
                            </h2>
                            <p className="text-base text-slate-600 leading-relaxed">
                                Most people track their financial position across scattered statements, mental math, multiple bank portals, and forgotten notes.
                            </p>
                        </div>

                        {/* Scattered Sources Visualization Table */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                            {[
                                { title: 'Bank Accounts', note: '3 Institutions' },
                                { title: 'BO Accounts', note: 'Stock Portfolio' },
                                { title: 'FDR & DPS', note: 'Fixed Savings' },
                                { title: 'Property', note: 'Real Estate Asset' },
                                { title: 'Personal Loans', note: 'Liabilities' },
                                { title: 'Credit Cards', note: 'Monthly Balance' },
                                { title: 'Mobile Wallets', note: 'bKash / Nagad' },
                                { title: 'Cash Reserves', note: 'Physical Vault' },
                                { title: 'Monthly Expenses', note: 'Outflow Log' },
                                { title: 'Fixed Income', note: 'Bonds & Treasuries' },
                            ].map((item, idx) => (
                                <div key={idx} className="border border-slate-200 p-5 space-y-2 bg-[#FBFBFA]">
                                    <span className="text-xs font-mono font-bold text-slate-400 block">0{idx + 1}</span>
                                    <h4 className="text-sm font-semibold text-slate-900">{item.title}</h4>
                                    <p className="text-[11px] text-slate-500 font-mono">{item.note}</p>
                                </div>
                            ))}
                        </div>

                        {/* Visual Transition */}
                        <div className="pt-8 border-t border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
                            <div className="space-y-1">
                                <span className="text-xs font-mono uppercase tracking-widest text-emerald-800 font-bold">
                                    THE SOLUTION
                                </span>
                                <h3 className="font-serif text-2xl sm:text-3xl font-normal text-slate-900">
                                    One clear picture.
                                </h3>
                            </div>
                            <p className="text-sm text-slate-600 max-w-xl">
                                ZoraFund consolidates all your financial assets, debts, and cash flows into a single unified ledger that stays accurate automatically over time.
                            </p>
                        </div>

                    </div>
                </section>

                {/* SECTION 3: NET WORTH ("Know what you actually own") */}
                <section id="net-worth" className="py-24 border-b border-slate-200/80">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
                        
                        <div className="max-w-2xl space-y-3">
                            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-slate-500">
                                Core Principle
                            </span>
                            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-slate-900 leading-tight">
                                Know what you actually own.
                            </h2>
                        </div>

                        {/* Mathematical Equation & Calculation Layout */}
                        <div className="bg-white border border-slate-900 p-8 sm:p-12 space-y-12">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center border-b border-slate-200 pb-10">
                                
                                {/* Assets */}
                                <div className="space-y-2">
                                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider block">
                                        TOTAL ASSETS
                                    </span>
                                    <div className="text-3xl font-mono font-bold text-slate-900 tabular-nums">
                                        ৳ 32,40,000
                                    </div>
                                    <p className="text-xs text-slate-500 font-mono">Real estate, cash, stocks, FDRs</p>
                                </div>

                                {/* Minus Liabilities */}
                                <div className="space-y-2 border-t md:border-t-0 md:border-l border-slate-200 pt-6 md:pt-0 md:pl-8">
                                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider block">
                                        LESS LIABILITIES
                                    </span>
                                    <div className="text-3xl font-mono font-bold text-slate-600 tabular-nums">
                                        - ৳ 7,53,500
                                    </div>
                                    <p className="text-xs text-slate-500 font-mono">Loans, mortgages, credit card debt</p>
                                </div>

                                {/* Equals Net Worth */}
                                <div className="space-y-2 border-t md:border-t-0 md:border-l-2 border-slate-900 pt-6 md:pt-0 md:pl-8 bg-slate-50/80 p-4">
                                    <span className="text-xs font-mono font-extrabold text-slate-900 uppercase tracking-wider block">
                                        NET WORTH
                                    </span>
                                    <div className="text-3xl sm:text-4xl font-mono font-black text-slate-900 tabular-nums">
                                        ৳ 24,86,500
                                    </div>
                                    <p className="text-xs font-bold text-emerald-800 font-mono">+৳ 1,42,000 this quarter</p>
                                </div>

                            </div>

                            {/* Restrained Historical Trajectory Chart */}
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-sm font-mono font-bold text-slate-900 uppercase tracking-wider">
                                        Historical Net Worth Progression (2025 - 2026)
                                    </h4>
                                    <span className="text-xs font-mono text-slate-500">12-Month Audited View</span>
                                </div>

                                <div className="h-56 w-full pt-4">
                                    <svg className="w-full h-full overflow-visible" viewBox="0 0 600 160" preserveAspectRatio="none">
                                        {/* Horizontal gridlines */}
                                        <line x1="0" y1="0" x2="600" y2="0" stroke="#e2e8f0" strokeWidth="1" />
                                        <line x1="0" y1="40" x2="600" y2="40" stroke="#f1f5f9" strokeWidth="1" />
                                        <line x1="0" y1="80" x2="600" y2="80" stroke="#f1f5f9" strokeWidth="1" />
                                        <line x1="0" y1="120" x2="600" y2="120" stroke="#f1f5f9" strokeWidth="1" />
                                        <line x1="0" y1="160" x2="600" y2="160" stroke="#e2e8f0" strokeWidth="1" />

                                        {/* Trend Path */}
                                        <path
                                            d="M 0,140 L 60,135 L 120,128 L 180,120 L 240,110 L 300,105 L 360,88 L 420,80 L 480,62 L 540,45 L 600,20"
                                            fill="none"
                                            stroke="#0f172a"
                                            strokeWidth="2.5"
                                        />

                                        {/* Specific Data Points */}
                                        <circle cx="0" cy="140" r="4" fill="#0f172a" />
                                        <circle cx="300" cy="105" r="4" fill="#0f172a" />
                                        <circle cx="600" cy="20" r="4" fill="#0f172a" />
                                    </svg>
                                </div>

                                <div className="flex justify-between text-xs font-mono text-slate-500 pt-2 border-t border-slate-200">
                                    <span>Q1 2025 (৳ 18.2L)</span>
                                    <span>Q3 2025 (৳ 21.0L)</span>
                                    <span>Q1 2026 (৳ 24.86L)</span>
                                </div>
                            </div>

                        </div>

                    </div>
                </section>

                {/* SECTION 4: FINANCIAL INTELLIGENCE ("Numbers are useful. Context is better.") */}
                <section id="intelligence" className="py-24 border-b border-slate-200/80 bg-white">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
                        
                        <div className="max-w-3xl space-y-4">
                            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-slate-500">
                                Actionable Analytics
                            </span>
                            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-slate-900 leading-tight">
                                Numbers are useful.<br />
                                <span className="italic font-normal text-slate-700">Context is better.</span>
                            </h2>
                        </div>

                        {/* Analytical Product Interface (Editorial Cards with Realistic Synthesized Insights) */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                            
                            <div className="border border-slate-900 p-8 space-y-4 bg-[#FBFBFA]">
                                <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                                    <span>METRIC INSIGHT #01</span>
                                    <span className="text-emerald-800 font-bold">+7.0%</span>
                                </div>
                                <h3 className="text-base font-bold text-slate-900 leading-snug">
                                    Savings Rate Optimization
                                </h3>
                                <p className="text-sm text-slate-700 leading-relaxed font-mono">
                                    "Your savings rate increased from 21% to 28% over the past 90 days following reduced discretionary outflow."
                                </p>
                            </div>

                            <div className="border border-slate-900 p-8 space-y-4 bg-[#FBFBFA]">
                                <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                                    <span>METRIC INSIGHT #02</span>
                                    <span className="text-slate-900 font-bold">64% SHARE</span>
                                </div>
                                <h3 className="text-base font-bold text-slate-900 leading-snug">
                                    Investment Contribution
                                </h3>
                                <p className="text-sm text-slate-700 leading-relaxed font-mono">
                                    "Investment growth contributed 64% of this month's net-worth increase, outpacing active salary savings."
                                </p>
                            </div>

                            <div className="border border-slate-900 p-8 space-y-4 bg-[#FBFBFA]">
                                <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                                    <span>METRIC INSIGHT #03</span>
                                    <span className="text-slate-900 font-bold">31% RATIO</span>
                                </div>
                                <h3 className="text-base font-bold text-slate-900 leading-snug">
                                    Housing & Fixed Cost Ratio
                                </h3>
                                <p className="text-sm text-slate-700 leading-relaxed font-mono">
                                    "Housing and utility costs represent 31% of total monthly spending, remaining within healthy threshold bounds."
                                </p>
                            </div>

                        </div>

                    </div>
                </section>

                {/* SECTION 5: INVESTMENTS ("See your investments as part of your wealth") */}
                <section className="py-24 border-b border-slate-200/80">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
                        
                        <div className="max-w-3xl space-y-4">
                            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-slate-500">
                                Portfolio Integration
                            </span>
                            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-slate-900 leading-tight">
                                See your investments as part of your wealth.
                            </h2>
                            <p className="text-base text-slate-600 leading-relaxed">
                                ZoraFund treats investments as a core pillar of your total financial position—not an isolated trading account.
                            </p>
                        </div>

                        {/* Wealth Management Allocation Table */}
                        <div className="bg-white border border-slate-900 p-8 sm:p-12 space-y-8">
                            
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
                                <div>
                                    <span className="text-xs font-mono font-semibold uppercase text-slate-500 block">Total Investment Value</span>
                                    <div className="text-3xl font-mono font-bold text-slate-900 tabular-nums mt-1">
                                        ৳ 18,20,000
                                    </div>
                                </div>
                                <div className="text-left sm:text-right">
                                    <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 block w-fit sm:ml-auto">
                                        +12.8% Annualized Return
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {[
                                    { category: 'BO Stock Account (DSE / CSE)', amount: 840000, percentage: 46.1 },
                                    { category: 'Bank FDRs & Fixed Savings', amount: 500000, percentage: 27.5 },
                                    { category: 'Sovereign & Corporate Bonds', amount: 250000, percentage: 13.7 },
                                    { category: 'Mutual Funds & Unit Trusts', amount: 180000, percentage: 9.9 },
                                    { category: 'Other Alternative Assets', amount: 50000, percentage: 2.8 },
                                ].map((item, idx) => (
                                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b border-slate-100 text-xs font-mono space-y-2 sm:space-y-0 hover:bg-slate-50 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <span className="w-6 font-bold text-slate-400">0{idx + 1}</span>
                                            <span className="font-bold text-slate-900 text-sm font-sans">{item.category}</span>
                                        </div>
                                        <div className="flex items-center justify-between sm:justify-end gap-6">
                                            <span className="text-slate-500 font-semibold">{item.percentage}% of portfolio</span>
                                            <span className="font-bold text-slate-900 text-sm tabular-nums">{formatBDT(item.amount)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                        </div>

                    </div>
                </section>

                {/* SECTION 6: CASHFLOW ("Follow the movement of your money") */}
                <section id="cashflow" className="py-24 border-b border-slate-200/80 bg-white">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
                        
                        <div className="max-w-3xl space-y-4">
                            <span className="text-xs font-mono font-semibold uppercase tracking-widest text-slate-500">
                                Money Movement
                            </span>
                            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-slate-900 leading-tight">
                                Follow the movement of your money.
                            </h2>
                        </div>

                        {/* Visually Elegant Flow: Income -> Spending -> Saving -> Investing */}
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
                            
                            <div className="border border-slate-900 p-6 bg-[#FBFBFA] space-y-3">
                                <div className="flex items-center justify-between text-xs font-mono text-slate-500 border-b border-slate-200 pb-2">
                                    <span>STEP 01</span>
                                    <span className="font-bold text-slate-900">INFLOW</span>
                                </div>
                                <h4 className="text-lg font-bold text-slate-900">Monthly Income</h4>
                                <div className="text-xl font-mono font-bold text-emerald-800 tabular-nums">৳ 1,85,000</div>
                                <p className="text-[11px] text-slate-500 font-mono">Salary, dividends, business draw</p>
                            </div>

                            <div className="border border-slate-300 p-6 bg-[#FBFBFA] space-y-3">
                                <div className="flex items-center justify-between text-xs font-mono text-slate-500 border-b border-slate-200 pb-2">
                                    <span>STEP 02</span>
                                    <span className="font-bold text-slate-700">OUTFLOW</span>
                                </div>
                                <h4 className="text-lg font-bold text-slate-900">Monthly Spending</h4>
                                <div className="text-xl font-mono font-bold text-slate-900 tabular-nums">৳ 1,02,600</div>
                                <p className="text-[11px] text-slate-500 font-mono">Rent, utilities, food, living</p>
                            </div>

                            <div className="border border-slate-300 p-6 bg-[#FBFBFA] space-y-3">
                                <div className="flex items-center justify-between text-xs font-mono text-slate-500 border-b border-slate-200 pb-2">
                                    <span>STEP 03</span>
                                    <span className="font-bold text-slate-700">RETENTION</span>
                                </div>
                                <h4 className="text-lg font-bold text-slate-900">Liquid Savings</h4>
                                <div className="text-xl font-mono font-bold text-slate-900 tabular-nums">৳ 42,400</div>
                                <p className="text-[11px] text-slate-500 font-mono">Bank accounts & emergency fund</p>
                            </div>

                            <div className="border border-slate-900 p-6 bg-slate-900 text-white space-y-3">
                                <div className="flex items-center justify-between text-xs font-mono text-slate-400 border-b border-slate-800 pb-2">
                                    <span>STEP 04</span>
                                    <span className="font-bold text-emerald-400">GROWTH</span>
                                </div>
                                <h4 className="text-lg font-bold text-white">Monthly Investing</h4>
                                <div className="text-xl font-mono font-bold text-emerald-400 tabular-nums">৳ 40,000</div>
                                <p className="text-[11px] text-slate-400 font-mono">Stocks, FDRs, bonds, DPS</p>
                            </div>

                        </div>

                    </div>
                </section>

                {/* SECTION 7 & 8: REAL FINANCIAL LIVES & BANGLADESH FIRST */}
                <section className="py-24 border-b border-slate-200/80">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
                        
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                            
                            <div className="lg:col-span-6 space-y-6">
                                <span className="text-xs font-mono font-semibold uppercase tracking-widest text-slate-500">
                                    Tailored Architecture
                                </span>
                                <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-slate-900 leading-tight">
                                    Built around how people actually manage money.
                                </h2>
                                <p className="text-base text-slate-600 leading-relaxed font-normal">
                                    ZoraFund is designed from the ground up to handle real-world asset structures—supporting localized instruments like FDRs, DPS schemes, BO accounts, and property alongside global multi-currency portfolios.
                                </p>
                            </div>

                            <div className="lg:col-span-6 border border-slate-900 bg-white p-8 space-y-6">
                                <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 border-b border-slate-200 pb-3">
                                    Supported Instrument Categories
                                </h4>

                                <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                                    <div className="p-3 border border-slate-200 space-y-1">
                                        <span className="font-bold text-slate-900 block font-sans">৳ BDT & Global Currencies</span>
                                        <span className="text-slate-500 text-[11px]">Multi-currency ledger</span>
                                    </div>
                                    <div className="p-3 border border-slate-200 space-y-1">
                                        <span className="font-bold text-slate-900 block font-sans">FDR & DPS Schemes</span>
                                        <span className="text-slate-500 text-[11px]">Fixed deposit tracking</span>
                                    </div>
                                    <div className="p-3 border border-slate-200 space-y-1">
                                        <span className="font-bold text-slate-900 block font-sans">BO Stock Accounts</span>
                                        <span className="text-slate-500 text-[11px]">Equities & mutual funds</span>
                                    </div>
                                    <div className="p-3 border border-slate-200 space-y-1">
                                        <span className="font-bold text-slate-900 block font-sans">Real Estate & Assets</span>
                                        <span className="text-slate-500 text-[11px]">Illiquid property valuation</span>
                                    </div>
                                    <div className="p-3 border border-slate-200 space-y-1">
                                        <span className="font-bold text-slate-900 block font-sans">Loans & Credit Cards</span>
                                        <span className="text-slate-500 text-[11px]">Liability amortization</span>
                                    </div>
                                    <div className="p-3 border border-slate-200 space-y-1">
                                        <span className="font-bold text-slate-900 block font-sans">Cash & Mobile Money</span>
                                        <span className="text-slate-500 text-[11px]">bKash, Nagad, Cash reserves</span>
                                    </div>
                                </div>
                            </div>

                        </div>

                    </div>
                </section>

                {/* SECTION 9 & 10: LONG-TERM WEALTH & BRAND PHILOSOPHY */}
                <section className="py-28 border-b border-slate-200/80 bg-white">
                    <div className="max-w-5xl mx-auto px-6 lg:px-12 text-center space-y-12">
                        
                        <div className="space-y-6 max-w-3xl mx-auto">
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400">
                                Brand Philosophy
                            </span>
                            <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-slate-900 tracking-tight leading-tight">
                                Less financial noise.<br />
                                <span className="italic font-normal text-slate-700">More financial clarity.</span>
                            </h2>
                            <p className="text-base text-slate-600 leading-relaxed">
                                ZoraFund helps you understand what you own, what you owe, where your money goes, and how your wealth changes over time. Visibility leads to understanding, which leads to consistent long-term growth.
                            </p>
                        </div>

                    </div>
                </section>

                {/* FINAL EDITORIAL CTA */}
                <section className="py-24 bg-[#FBFBFA]">
                    <div className="max-w-4xl mx-auto px-6 lg:px-12 text-center space-y-8">
                        <div className="space-y-3">
                            <h2 className="font-serif text-4xl sm:text-5xl font-normal text-slate-900">
                                Know your money.<br />
                                <span className="italic font-normal text-slate-700">Build with clarity.</span>
                            </h2>
                        </div>

                        <div className="pt-4 flex justify-center">
                            <Link
                                href={auth.user ? route('dashboard') : route('register')}
                                className="px-9 py-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider transition-colors inline-flex items-center gap-3"
                            >
                                <span>Get Started</span>
                                <ArrowRight className="h-4 w-4" />
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="border-t border-slate-200 py-12 bg-white text-xs font-mono text-slate-500">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-3">
                            <div className="h-6 w-6 bg-slate-900 text-white font-serif font-bold text-xs flex items-center justify-center">
                                Z
                            </div>
                            <span className="font-bold text-slate-900 font-sans">ZoraFund</span>
                            <span>&copy; {new Date().getFullYear()} ZoraFund. All rights reserved.</span>
                        </div>

                        <div className="flex items-center gap-8 text-slate-600 font-sans">
                            <Link href={route('login')} className="hover:text-slate-900 transition-colors">Sign In</Link>
                            <Link href={route('register')} className="hover:text-slate-900 transition-colors">Register</Link>
                            <span className="hover:text-slate-900 transition-colors cursor-pointer">Security</span>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
}
