import AppLayout from '@/Layouts/AppLayout';
import { Head, Link } from '@inertiajs/react';
import { 
    LineChart, 
    ShieldCheck, 
    Zap, 
    TrendingUp, 
    Calendar, 
    FileText, 
    CheckCircle2, 
    Lock,
    Building2,
    Sparkles
} from 'lucide-react';

export default function UpgradePrompt() {
    const features = [
        {
            icon: LineChart,
            title: 'Equity & Stock FIFO Lot Costing',
            description: 'Full DSE/CSE stock tracking with automated brokerage fees (Brokerage, AIT, LAGA), breakeven price math, and FIFO lot matching.',
        },
        {
            icon: Building2,
            title: 'Treasury Bonds & Debt Pricing Engine',
            description: 'Track Government Treasury Bonds (5y–20y), Treasury Bills, and Sanchayapatra with clean/dirty price formulas and 30/360 day-count math.',
        },
        {
            icon: TrendingUp,
            title: 'Daily Interest Accrual Engine',
            description: 'FDRs and debt securities accrue interest daily, providing smooth and accurate daily Net Worth snapshot progression.',
        },
        {
            icon: Calendar,
            title: 'Passive Income Cash-Flow Calendar',
            description: 'Visualize expected future cash drops: upcoming stock dividend payment dates, bond coupons, and monthly Sanchayapatra profits.',
        },
        {
            icon: Zap,
            title: 'XIRR Annualized Money-Weighted Return',
            description: 'Calculate true annualized investment performance (XIRR and TWR) accounting for timing of deposits, buys, and withdrawals.',
        },
        {
            icon: FileText,
            title: 'Certified PDF Tax & Valuation Suite',
            description: 'Generate downloadable PDF Tax Statements (evaluating the BDT 5,000,000 exemption limit) and Bank Portfolio Value Certificates.',
        },
    ];

    return (
        <AppLayout header="Pro Investment Suite">
            <Head title="Upgrade to Pro — Investment Suite" />

            <div className="max-w-5xl mx-auto py-4 sm:py-8">
                {/* Hero Header */}
                <div className="relative overflow-hidden bg-slate-900 text-white border border-slate-800 p-8 sm:p-12 text-center shadow-xl">
                    <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
                    
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-mono font-bold uppercase tracking-widest mb-6">
                        <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                        <span>Pro Tier Feature</span>
                    </div>

                    <h1 className="font-serif text-2xl sm:text-4xl font-bold tracking-tight text-white mb-4 max-w-2xl mx-auto">
                        Elevate Your Financial Horizon with the Pro Investment Suite
                    </h1>

                    <p className="text-slate-300 text-sm sm:text-base max-w-2xl mx-auto mb-8 leading-relaxed font-sans">
                        Track capital market equities, government debt securities, daily FDR interest accruals, passive income cash flows, and certified tax statements in one seamless dashboard.
                    </p>

                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <button 
                            onClick={() => alert('Subscription payment integration: Contact support or upgrade plan in user settings.')}
                            className="w-full sm:w-auto px-8 py-3.5 bg-amber-500 text-slate-950 font-bold text-sm uppercase tracking-wider hover:bg-amber-400 transition-all shadow-lg cursor-pointer flex items-center justify-center gap-2"
                        >
                            <ShieldCheck className="h-4 w-4" />
                            <span>Upgrade to Pro Now</span>
                        </button>
                        
                        <Link 
                            href={route('dashboard')}
                            className="w-full sm:w-auto px-6 py-3.5 bg-slate-800 text-slate-300 hover:text-white hover:bg-slate-700 font-mono text-xs uppercase tracking-wider transition-all border border-slate-700 text-center"
                        >
                            Back to Dashboard
                        </Link>
                    </div>
                </div>

                {/* Features Grid */}
                <div className="mt-12">
                    <div className="text-center mb-8">
                        <h2 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                            Everything Included in Pro Investments
                        </h2>
                        <p className="text-slate-500 text-xs font-mono uppercase tracking-wider mt-1">
                            Institutional financial math tailored for individual wealth builders
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {features.map((feature, idx) => (
                            <div key={idx} className="bg-white border border-slate-200 p-6 flex flex-col justify-between hover:border-slate-400 transition-all shadow-xs group">
                                <div>
                                    <div className="h-10 w-10 bg-slate-900 text-white flex items-center justify-center mb-4 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors">
                                        <feature.icon className="h-5 w-5" />
                                    </div>
                                    <h3 className="font-bold text-slate-900 text-base mb-2 font-sans">{feature.title}</h3>
                                    <p className="text-slate-600 text-xs leading-relaxed">{feature.description}</p>
                                </div>

                                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-1.5 text-emerald-600 text-xs font-bold font-mono">
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                    <span>Included in Pro</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Guarantee Banner */}
                <div className="mt-12 bg-slate-50 border border-slate-200 p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Lock className="h-6 w-6 text-slate-700 shrink-0" />
                        <div>
                            <p className="font-bold text-slate-900 text-sm">Need a Custom Enterprise Setup?</p>
                            <p className="text-slate-600 text-xs">For multi-account wealth advisors or family offices needing custom reporting.</p>
                        </div>
                    </div>
                    <Link 
                        href={route('profile.edit')}
                        className="px-4 py-2 bg-slate-900 text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-slate-800 shrink-0"
                    >
                        Account Settings
                    </Link>
                </div>
            </div>
        </AppLayout>
    );
}
