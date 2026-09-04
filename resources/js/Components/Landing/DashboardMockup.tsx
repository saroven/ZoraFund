import { ArrowUpRight, TrendingUp, Wallet, Landmark, Smartphone, ShieldCheck } from 'lucide-react';

export default function DashboardMockup() {
    return (
        <div
            className="w-full max-w-5xl mx-auto rounded-sm border-2 border-slate-900 bg-white shadow-2xl overflow-hidden"
            aria-hidden="true"
        >
            {/* macOS / Modern Browser Frame Header */}
            <div className="bg-slate-900 px-4 py-3 flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-rose-500/80 inline-block" />
                    <span className="h-3 w-3 rounded-full bg-amber-500/80 inline-block" />
                    <span className="h-3 w-3 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <div className="px-3 sm:px-6 py-1 bg-slate-800/90 rounded-xs text-[11px] font-mono text-slate-300 border border-slate-700/60 max-w-[190px] sm:max-w-xs truncate flex items-center gap-1.5 sm:gap-2">
                    <ShieldCheck className="h-3 w-3 text-emerald-400 shrink-0" />
                    <span className="truncate">app.zorafund.com/dashboard</span>
                </div>
                <div className="text-[11px] font-mono text-slate-400 hidden sm:block">
                    LIVE PREVIEW
                </div>
                <div className="w-12 sm:hidden" aria-hidden="true" />
            </div>

            {/* Dashboard Mockup Content */}
            <div className="p-4 sm:p-8 bg-[#F8FAFC] space-y-6">
                {/* Top Stat Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white p-5 border border-slate-200/80 rounded-xs shadow-2xs space-y-1">
                        <span className="text-[11px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                            Net Worth
                        </span>
                        <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900">
                            ৳ 24,86,500
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-mono text-emerald-700 font-bold">
                            <TrendingUp className="h-3 w-3" />
                            <span>+15.9% vs Last Year</span>
                        </div>
                    </div>

                    <div className="bg-white p-5 border border-slate-200/80 rounded-xs shadow-2xs space-y-1">
                        <span className="text-[11px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                            Liquid Capital (Savings/DPS)
                        </span>
                        <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900">
                            ৳ 13,20,000
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 block">
                            5.4 Months Runway Cushion
                        </span>
                    </div>

                    <div className="bg-white p-5 border border-slate-200/80 rounded-xs shadow-2xs space-y-1">
                        <span className="text-[11px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                            Total Liabilities
                        </span>
                        <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-700">
                            ৳ 7,53,500
                        </div>
                        <span className="text-[11px] font-mono text-emerald-700 font-bold block">
                            DTI Ratio: 23.4% (Healthy)
                        </span>
                    </div>
                </div>

                {/* Account Cards & Mini Allocation Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Active Accounts Ledger */}
                    <div className="lg:col-span-7 bg-white p-5 border border-slate-200/80 rounded-xs shadow-2xs space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h4 className="font-serif font-bold text-slate-900 text-sm">
                                Consolidated Accounts
                            </h4>
                            <span className="text-[11px] font-mono text-slate-500">6 Active Feeds</span>
                        </div>

                        <div className="space-y-2.5">
                            {[
                                { name: 'BRAC Bank (Savings & Salary)', type: 'Bank Account', icon: Landmark, amount: '৳ 6,80,000', change: '+৳ 45,000' },
                                { name: 'City Brokerage (BO Equities)', type: 'BO Stock Account', icon: ArrowUpRight, amount: '৳ 8,40,000', change: '+12.4%' },
                                { name: 'IDLC 5-Year Fixed DPS', type: 'Fixed Savings', icon: Wallet, amount: '৳ 5,00,000', change: '8.5% p.a.' },
                                { name: 'bKash Merchant & Personal', type: 'Mobile Wallet', icon: Smartphone, amount: '৳ 1,40,000', change: 'Liquid' },
                            ].map((acc, i) => {
                                const Icon = acc.icon;
                                return (
                                    <div key={i} className="flex items-center justify-between p-2.5 hover:bg-slate-50 rounded-xs border border-slate-100 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-slate-100 text-slate-700 rounded-xs">
                                                <Icon className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <div className="text-xs font-semibold text-slate-900">{acc.name}</div>
                                                <div className="text-[10px] font-mono text-slate-500">{acc.type}</div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="text-xs font-mono font-bold text-slate-900">{acc.amount}</div>
                                            <div className="text-[10px] font-mono text-emerald-700 font-medium">{acc.change}</div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Asset Breakdown Visual */}
                    <div className="lg:col-span-5 bg-white p-5 border border-slate-200/80 rounded-xs shadow-2xs space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h4 className="font-serif font-bold text-slate-900 text-sm">
                                Asset Distribution
                            </h4>
                            <span className="text-[11px] font-mono text-emerald-700 font-bold">Audited</span>
                        </div>

                        <div className="space-y-3 pt-1">
                            {[
                                { label: 'Equities & Stocks', pct: '46.1%', amount: '৳ 8.40L', color: 'bg-slate-900' },
                                { label: 'Fixed Deposits & DPS', pct: '27.5%', amount: '৳ 5.00L', color: 'bg-emerald-700' },
                                { label: 'Government Bonds', pct: '13.7%', amount: '৳ 2.50L', color: 'bg-indigo-600' },
                                { label: 'Liquid Cash & E-Wallet', pct: '12.7%', amount: '৳ 2.30L', color: 'bg-amber-600' },
                            ].map((item, idx) => (
                                <div key={idx} className="space-y-1">
                                    <div className="flex justify-between text-xs font-mono">
                                        <span className="text-slate-700">{item.label}</span>
                                        <span className="font-bold text-slate-900">{item.pct}</span>
                                    </div>
                                    <div className="w-full bg-slate-100 h-2 rounded-xs overflow-hidden">
                                        <div className={`${item.color} h-full rounded-xs`} style={{ width: item.pct }} />
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xs text-[11px] font-mono text-emerald-900 flex items-center justify-between mt-2">
                            <span>Monthly Net Savings:</span>
                            <span className="font-bold">+৳ 82,400</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
