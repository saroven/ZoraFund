import { PageProps } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

export default function Welcome({ auth }: PageProps) {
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
                
                {/* Minimal Top Brand Line */}
                <div className="h-1.5 w-full bg-slate-900" />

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
                            <a href="#net-worth" className="hover:text-slate-900 transition-colors">Net Worth</a>
                            <a href="#intelligence" className="hover:text-slate-900 transition-colors">Intelligence</a>
                            <a href="#investments" className="hover:text-slate-900 transition-colors">Investments</a>
                            <a href="#cashflow" className="hover:text-slate-900 transition-colors">Cashflow</a>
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

                {/* 1. HERO: Prominent Signature Financial Composition */}
                <section className="pt-16 sm:pt-24 pb-24 lg:pb-32 border-b border-slate-200">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12">
                        <div className="space-y-16">
                            
                            {/* Headline & Body Copy */}
                            <div className="max-w-4xl space-y-6">
                                <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-normal leading-[1.05] text-slate-900 tracking-tight">
                                    Your money is complicated.<br />
                                    <span className="italic text-slate-700">Understanding it shouldn't be.</span>
                                </h1>
                                <p className="text-lg sm:text-xl text-slate-600 leading-relaxed max-w-2xl font-normal">
                                    ZoraFund brings your accounts, investments, assets, liabilities, income and spending together so you can understand your complete financial position.
                                </p>
                                <div className="flex flex-wrap items-center gap-4 pt-2">
                                    <Link
                                        href={auth.user ? route('dashboard') : route('register')}
                                        className="px-8 py-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider transition-colors inline-flex items-center gap-3"
                                    >
                                        <span>Get Started</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                    <a
                                        href="#net-worth"
                                        className="px-8 py-4 border border-slate-300 hover:border-slate-900 text-slate-800 font-semibold text-xs uppercase tracking-wider transition-colors"
                                    >
                                        Explore ZoraFund
                                    </a>
                                </div>
                            </div>

                            {/* Signature Financial Instrument Composition (Full Width Aspect) */}
                            <div className="border-2 border-slate-900 bg-white p-8 sm:p-12 lg:p-16">
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                                    
                                    {/* Left: Net Worth Master Figure */}
                                    <div className="lg:col-span-7 space-y-6">
                                        <div className="space-y-2">
                                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                                CONSOLIDATED NET WORTH
                                            </span>
                                            <div className="text-5xl sm:text-6xl lg:text-7xl font-mono font-bold tracking-tight text-slate-900 tabular-nums">
                                                ৳ 24,86,500
                                            </div>
                                        </div>

                                        {/* Subtle Historical Trendline */}
                                        <div className="pt-4 space-y-2">
                                            <div className="h-20 w-full">
                                                <svg className="w-full h-full overflow-visible" viewBox="0 0 500 50" preserveAspectRatio="none">
                                                    <line x1="0" y1="25" x2="500" y2="25" stroke="#f1f5f9" strokeDasharray="3 3" />
                                                    <path
                                                        d="M0 45 L60 42 L120 40 L180 32 L240 35 L300 24 L360 26 L420 16 L480 12 L500 4"
                                                        fill="none"
                                                        stroke="#0f172a"
                                                        strokeWidth="3"
                                                        strokeLinecap="round"
                                                    />
                                                    <circle cx="500" cy="4" r="4" fill="#0f172a" />
                                                </svg>
                                            </div>
                                            <div className="flex justify-between text-xs font-mono text-slate-500 pt-2 border-t border-slate-100">
                                                <span>12-MONTH HISTORY</span>
                                                <span className="text-emerald-800 font-bold">+৳ 3,42,000 (+15.9%)</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: Assets & Liabilities Ledger Pillars */}
                                    <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l-2 border-slate-200 pt-8 lg:pt-0 lg:pl-12 space-y-8">
                                        <div className="space-y-1">
                                            <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                                TOTAL ASSETS
                                            </span>
                                            <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900 tabular-nums">
                                                ৳ 32,40,000
                                            </div>
                                            <p className="text-xs text-slate-500">Bank accounts, FDRs, stocks, property</p>
                                        </div>

                                        <div className="space-y-1 border-t border-slate-100 pt-6">
                                            <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                                TOTAL LIABILITIES
                                            </span>
                                            <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-600 tabular-nums">
                                                ৳ 7,53,500
                                            </div>
                                            <p className="text-xs text-slate-500">Loans, credit card balances, mortgages</p>
                                        </div>

                                        <div className="space-y-1 border-t border-slate-100 pt-6">
                                            <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                                MONTHLY NET CASHFLOW
                                            </span>
                                            <div className="text-xl font-mono font-bold text-emerald-800 tabular-nums">
                                                +৳ 82,400 / month
                                            </div>
                                        </div>
                                    </div>

                                </div>
                            </div>

                        </div>
                    </div>
                </section>

                {/* 2. THE PROBLEM: Asymmetric Fragmented vs. Clear Picture */}
                <section className="py-24 border-b border-slate-200 bg-white">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                            
                            {/* Left Column Text */}
                            <div className="lg:col-span-5 space-y-6 sticky top-28">
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400">
                                    THE FRAGMENTATION PROBLEM
                                </span>
                                <h2 className="font-serif text-4xl sm:text-5xl font-normal text-slate-900 leading-tight">
                                    Your financial life is scattered.
                                </h2>
                                <p className="text-lg text-slate-600 leading-relaxed font-normal">
                                    Most people manage wealth across separate bank portals, stock brokerages, paper statements, and mental estimates. No single view exists.
                                </p>
                            </div>

                            {/* Right Column: Editorial Visual Transition (Fragmented Sources List -> One Clear Picture) */}
                            <div className="lg:col-span-7 space-y-12">
                                
                                {/* Fragmented Sources Typographic List */}
                                <div className="space-y-3">
                                    <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block mb-4">
                                        SCATTERED FINANCIAL SOURCES
                                    </span>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm font-mono text-slate-700">
                                        <div className="p-3 border-l-2 border-slate-300 bg-[#FBFBFA]">Bank Accounts (3 Institutions)</div>
                                        <div className="p-3 border-l-2 border-slate-300 bg-[#FBFBFA]">BO Stock Accounts</div>
                                        <div className="p-3 border-l-2 border-slate-300 bg-[#FBFBFA]">FDR & DPS Fixed Savings</div>
                                        <div className="p-3 border-l-2 border-slate-300 bg-[#FBFBFA]">Real Estate & Property</div>
                                        <div className="p-3 border-l-2 border-slate-300 bg-[#FBFBFA]">Personal Loans & Mortgages</div>
                                        <div className="p-3 border-l-2 border-slate-300 bg-[#FBFBFA]">Credit Card Debts</div>
                                        <div className="p-3 border-l-2 border-slate-300 bg-[#FBFBFA]">Physical Cash Reserves</div>
                                        <div className="p-3 border-l-2 border-slate-300 bg-[#FBFBFA]">Mobile Money (bKash/Nagad)</div>
                                        <div className="p-3 border-l-2 border-slate-300 bg-[#FBFBFA]">Monthly Outflow Logs</div>
                                        <div className="p-3 border-l-2 border-slate-300 bg-[#FBFBFA]">Fixed Income & Bonds</div>
                                    </div>
                                </div>

                                {/* Transition Indicator */}
                                <div className="pt-8 border-t-2 border-slate-900 space-y-4">
                                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-800 block">
                                        TRANSFORMATION
                                    </span>
                                    <h3 className="font-serif text-3xl sm:text-4xl font-normal text-slate-900">
                                        One clear picture.
                                    </h3>
                                    <p className="text-base text-slate-600 leading-relaxed font-normal">
                                        ZoraFund unifies these disparate financial streams into one accurate, real-time balance sheet. You always know exactly where you stand.
                                    </p>
                                </div>

                            </div>

                        </div>
                    </div>
                </section>

                {/* 3. NET WORTH: Major Editorial Statement ("Know what you actually own.") */}
                <section id="net-worth" className="py-24 sm:py-32 border-b border-slate-200">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
                        
                        <div className="max-w-3xl space-y-4">
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400">
                                CORE FINANCIAL METRIC
                            </span>
                            <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-normal text-slate-900 leading-tight">
                                Know what you actually own.
                            </h2>
                            <p className="text-lg text-slate-600 leading-relaxed font-normal">
                                Revenue is vanity. Cashflow is sanity. Net worth is reality. ZoraFund puts your true net worth front and center.
                            </p>
                        </div>

                        {/* Large Mathematical Wealth Equation */}
                        <div className="bg-white border-2 border-slate-900 p-8 sm:p-16 space-y-12">
                            
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center text-slate-900">
                                
                                {/* Assets Column */}
                                <div className="md:col-span-4 space-y-2">
                                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                        ASSETS
                                    </span>
                                    <div className="text-3xl sm:text-4xl font-mono font-bold tabular-nums">
                                        ৳ 32,40,000
                                    </div>
                                    <p className="text-xs text-slate-500">Properties, stocks, FDRs, bank balances</p>
                                </div>

                                {/* Minus Sign */}
                                <div className="md:col-span-1 text-center font-serif text-3xl text-slate-400 font-bold hidden md:block">
                                    —
                                </div>

                                {/* Liabilities Column */}
                                <div className="md:col-span-3 space-y-2">
                                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                        LIABILITIES
                                    </span>
                                    <div className="text-3xl sm:text-4xl font-mono font-bold text-slate-600 tabular-nums">
                                        ৳ 7,53,500
                                    </div>
                                    <p className="text-xs text-slate-500">Bank loans & credit cards</p>
                                </div>

                                {/* Equals Sign */}
                                <div className="md:col-span-1 text-center font-serif text-3xl text-slate-400 font-bold hidden md:block">
                                    =
                                </div>

                                {/* Net Worth Column */}
                                <div className="md:col-span-3 space-y-2 bg-[#FBFBFA] p-6 border-l-4 border-slate-900">
                                    <span className="text-xs font-mono font-extrabold text-slate-900 uppercase tracking-widest block">
                                        NET WORTH
                                    </span>
                                    <div className="text-3xl sm:text-4xl font-mono font-black text-slate-900 tabular-nums">
                                        ৳ 24,86,500
                                    </div>
                                    <span className="text-xs font-mono font-bold text-emerald-800 block">+15.9% YoY</span>
                                </div>

                            </div>

                            {/* Serious Historical Progression Chart */}
                            <div className="pt-8 border-t border-slate-200 space-y-6">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <h3 className="text-base font-serif font-bold text-slate-900">
                                        Multi-Year Trajectory Analysis
                                    </h3>
                                    <span className="text-xs font-mono text-slate-500">Quarterly Audited Progression</span>
                                </div>

                                <div className="h-64 w-full pt-4">
                                    <svg className="w-full h-full overflow-visible" viewBox="0 0 800 200" preserveAspectRatio="none">
                                        {/* Horizontal gridlines */}
                                        <line x1="0" y1="0" x2="800" y2="0" stroke="#e2e8f0" strokeWidth="1" />
                                        <line x1="0" y1="50" x2="800" y2="50" stroke="#f1f5f9" strokeWidth="1" />
                                        <line x1="0" y1="100" x2="800" y2="100" stroke="#f1f5f9" strokeWidth="1" />
                                        <line x1="0" y1="150" x2="800" y2="150" stroke="#f1f5f9" strokeWidth="1" />
                                        <line x1="0" y1="200" x2="800" y2="200" stroke="#e2e8f0" strokeWidth="1" />

                                        {/* Historical Path */}
                                        <path
                                            d="M 0,180 L 160,165 L 320,130 L 480,110 L 640,65 L 800,25"
                                            fill="none"
                                            stroke="#0f172a"
                                            strokeWidth="3"
                                        />

                                        {/* Points */}
                                        <circle cx="0" cy="180" r="4" fill="#0f172a" />
                                        <circle cx="160" cy="165" r="4" fill="#0f172a" />
                                        <circle cx="320" cy="130" r="4" fill="#0f172a" />
                                        <circle cx="480" cy="110" r="4" fill="#0f172a" />
                                        <circle cx="640" cy="65" r="4" fill="#0f172a" />
                                        <circle cx="800" cy="25" r="5" fill="#0f172a" />
                                    </svg>
                                </div>

                                <div className="grid grid-cols-3 sm:grid-cols-6 text-xs font-mono text-slate-500 pt-2 border-t border-slate-200">
                                    <div>Q1 2025<br/><strong className="text-slate-900">৳ 16.5L</strong></div>
                                    <div>Q2 2025<br/><strong className="text-slate-900">৳ 18.0L</strong></div>
                                    <div>Q3 2025<br/><strong className="text-slate-900">৳ 20.2L</strong></div>
                                    <div>Q4 2025<br/><strong className="text-slate-900">৳ 21.8L</strong></div>
                                    <div>Q1 2026<br/><strong className="text-slate-900">৳ 23.5L</strong></div>
                                    <div>CURRENT<br/><strong className="text-emerald-800">৳ 24.86L</strong></div>
                                </div>
                            </div>

                        </div>

                    </div>
                </section>

                {/* 4. FINANCIAL INTELLIGENCE: One Large Analytical Composition */}
                <section id="intelligence" className="py-24 border-b border-slate-200 bg-white">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
                        
                        <div className="max-w-3xl space-y-4">
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400">
                                FINANCIAL INTELLIGENCE
                            </span>
                            <h2 className="font-serif text-4xl sm:text-5xl font-normal text-slate-900 leading-tight">
                                Numbers are useful.<br />
                                <span className="italic text-slate-700">Context is better.</span>
                            </h2>
                        </div>

                        {/* Large Single Analytical Composition */}
                        <div className="border-2 border-slate-900 p-8 sm:p-12 space-y-10">
                            
                            {/* Primary Headline Insight */}
                            <div className="space-y-3 border-b border-slate-200 pb-8">
                                <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-800">
                                    PRIMARY INSIGHT
                                </span>
                                <h3 className="font-serif text-3xl sm:text-4xl text-slate-900">
                                    "Your savings rate increased from 21% to 28%."
                                </h3>
                                <p className="text-base text-slate-600 max-w-2xl font-normal">
                                    Reduced discretionary outflow combined with consistent fixed income interest resulted in an extra ৳ 42,400 monthly capital retention.
                                </p>
                            </div>

                            {/* Supported Context Visual Grid */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="p-6 border border-slate-200 space-y-3 bg-[#FBFBFA]">
                                    <span className="text-xs font-mono font-bold text-slate-500 uppercase">INVESTMENT EFFICIENCY</span>
                                    <p className="text-base font-semibold text-slate-900 leading-relaxed font-sans">
                                        "Investment growth contributed 64% of this month's net-worth increase, outpacing active monthly savings."
                                    </p>
                                </div>

                                <div className="p-6 border border-slate-200 space-y-3 bg-[#FBFBFA]">
                                    <span className="text-xs font-mono font-bold text-slate-500 uppercase">SPENDING BOUNDS</span>
                                    <p className="text-base font-semibold text-slate-900 leading-relaxed font-sans">
                                        "Housing and utility costs represent 31% of total monthly spending, maintaining stable debt service coverage."
                                    </p>
                                </div>
                            </div>

                        </div>

                    </div>
                </section>

                {/* 5. INVESTMENTS: Asset Part of Total Wealth */}
                <section id="investments" className="py-24 border-b border-slate-200">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
                        
                        <div className="max-w-3xl space-y-4">
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400">
                                ASSET ALLOCATION
                            </span>
                            <h2 className="font-serif text-4xl sm:text-5xl font-normal text-slate-900 leading-tight">
                                See your investments as part of your wealth.
                            </h2>
                            <p className="text-lg text-slate-600 leading-relaxed font-normal">
                                Your investments aren't an isolated trading screen. They are a core component of your total wealth strategy.
                            </p>
                        </div>

                        {/* Large Portfolio Asset Composition */}
                        <div className="bg-white border-2 border-slate-900 p-8 sm:p-12 space-y-8">
                            
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
                                <div>
                                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest">TOTAL INVESTMENT PORTFOLIO</span>
                                    <div className="text-4xl font-mono font-bold text-slate-900 tabular-nums mt-1">
                                        ৳ 18,20,000
                                    </div>
                                </div>
                                <div className="text-left sm:text-right">
                                    <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 px-3 py-1 inline-block">
                                        +12.8% Annual Growth Rate
                                    </span>
                                </div>
                            </div>

                            <div className="space-y-4">
                                {[
                                    { name: 'BO Account Equities (Stocks)', amount: 840000, share: '46.1%' },
                                    { name: 'Bank FDR & Fixed Savings', amount: 500000, share: '27.5%' },
                                    { name: 'Government & Corporate Bonds', amount: 250000, share: '13.7%' },
                                    { name: 'Mutual Funds & Unit Trusts', amount: 180000, share: '9.9%' },
                                    { name: 'Other Alternative Assets', amount: 50000, share: '2.8%' },
                                ].map((item, idx) => (
                                    <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b border-slate-100 text-sm hover:bg-slate-50 transition-colors">
                                        <span className="font-semibold text-slate-900">{item.name}</span>
                                        <div className="flex items-center gap-8 font-mono text-xs mt-2 sm:mt-0">
                                            <span className="text-slate-500">{item.share}</span>
                                            <span className="font-bold text-slate-900 text-sm tabular-nums">{formatBDT(item.amount)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                        </div>

                    </div>
                </section>

                {/* 6. CASHFLOW: Directional Movement of Money */}
                <section id="cashflow" className="py-24 border-b border-slate-200 bg-white">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">
                        
                        <div className="max-w-3xl space-y-4">
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400">
                                CASHFLOW MOVEMENT
                            </span>
                            <h2 className="font-serif text-4xl sm:text-5xl font-normal text-slate-900 leading-tight">
                                Follow the movement of your money.
                            </h2>
                        </div>

                        {/* Directional Flow: Income -> Spending -> Saving -> Investing */}
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                
                                <div className="border-2 border-slate-900 p-6 space-y-3 bg-[#FBFBFA]">
                                    <span className="text-xs font-mono font-bold text-slate-500 block">01. INFLOW</span>
                                    <h4 className="text-xl font-serif font-bold text-slate-900">Income</h4>
                                    <div className="text-2xl font-mono font-bold text-emerald-800 tabular-nums">৳ 1,85,000</div>
                                    <p className="text-xs text-slate-500">Monthly salary & revenue</p>
                                </div>

                                <div className="border-2 border-slate-300 p-6 space-y-3 bg-[#FBFBFA]">
                                    <span className="text-xs font-mono font-bold text-slate-500 block">02. OUTFLOW</span>
                                    <h4 className="text-xl font-serif font-bold text-slate-900">Spending</h4>
                                    <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums">৳ 1,02,600</div>
                                    <p className="text-xs text-slate-500">Living expenses & debt</p>
                                </div>

                                <div className="border-2 border-slate-300 p-6 space-y-3 bg-[#FBFBFA]">
                                    <span className="text-xs font-mono font-bold text-slate-500 block">03. RETENTION</span>
                                    <h4 className="text-xl font-serif font-bold text-slate-900">Saving</h4>
                                    <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums">৳ 42,400</div>
                                    <p className="text-xs text-slate-500">Liquid reserves</p>
                                </div>

                                <div className="border-2 border-slate-900 p-6 space-y-3 bg-slate-900 text-white">
                                    <span className="text-xs font-mono font-bold text-slate-400 block">04. ACCUMULATION</span>
                                    <h4 className="text-xl font-serif font-bold text-white">Investing</h4>
                                    <div className="text-2xl font-mono font-bold text-emerald-400 tabular-nums">৳ 40,000</div>
                                    <p className="text-xs text-slate-400">Capital deployment</p>
                                </div>

                            </div>
                        </div>

                    </div>
                </section>

                {/* 7 & 8. REAL FINANCIAL LIVES & BANGLADESH CONTEXT */}
                <section className="py-24 border-b border-slate-200">
                    <div className="max-w-7xl mx-auto px-6 lg:px-12">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                            
                            <div className="lg:col-span-6 space-y-6">
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400">
                                    LOCALIZED ARCHITECTURE
                                </span>
                                <h2 className="font-serif text-4xl sm:text-5xl font-normal text-slate-900 leading-tight">
                                    Built around how people actually manage money.
                                </h2>
                                <p className="text-lg text-slate-600 leading-relaxed font-normal">
                                    ZoraFund isn't just a generic budgeting tool. It is a complete wealth management system supporting real local asset categories alongside multi-currency global accounts.
                                </p>
                            </div>

                            <div className="lg:col-span-6 border-2 border-slate-900 bg-white p-8 space-y-6">
                                <h4 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 border-b border-slate-200 pb-3">
                                    SUPPORTED ASSET CLASSES
                                </h4>

                                <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                                    <div className="p-3 border border-slate-200">৳ BDT Multi-Currency</div>
                                    <div className="p-3 border border-slate-200">FDR & DPS Fixed Schemes</div>
                                    <div className="p-3 border border-slate-200">BO Stock Accounts</div>
                                    <div className="p-3 border border-slate-200">Property & Real Estate</div>
                                    <div className="p-3 border border-slate-200">Bank Loans & Debt</div>
                                    <div className="p-3 border border-slate-200">bKash, Nagad & Cash</div>
                                </div>
                            </div>

                        </div>
                    </div>
                </section>

                {/* 9 & 10. BRAND PHILOSOPHY: Quiet & Confident */}
                <section className="py-32 border-b border-slate-200 bg-white">
                    <div className="max-w-5xl mx-auto px-6 lg:px-12 text-center space-y-10">
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400">
                            BRAND PHILOSOPHY
                        </span>
                        <h2 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-normal text-slate-900 leading-tight tracking-tight">
                            Less financial noise.<br />
                            <span className="italic text-slate-700">More financial clarity.</span>
                        </h2>
                        <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed font-normal">
                            ZoraFund helps you understand what you own, what you owe, where your money goes, and how your wealth changes over time.
                        </p>
                    </div>
                </section>

                {/* 14. FINAL EDITORIAL CTA */}
                <section className="py-24 bg-[#FBFBFA]">
                    <div className="max-w-4xl mx-auto px-6 lg:px-12 text-center space-y-8">
                        <h2 className="font-serif text-4xl sm:text-5xl font-normal text-slate-900">
                            Know your money.<br />
                            <span className="italic text-slate-700">Build with clarity.</span>
                        </h2>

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
