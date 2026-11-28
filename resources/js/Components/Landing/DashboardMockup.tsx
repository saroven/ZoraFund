import { ArrowDownLeft, ArrowUpRight, Clock, Landmark, Plus, Send, Smartphone, TrendingUp, Wallet } from 'lucide-react';

export default function DashboardMockup() {
    return (
        <div
            className="w-full max-w-5xl mx-auto rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
            aria-hidden="true"
        >
            {/* macOS / Modern Browser Frame Header */}
            <div className="bg-slate-900 px-4 py-3 flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full bg-rose-500/80 inline-block" />
                    <span className="h-3 w-3 rounded-full bg-amber-500/80 inline-block" />
                    <span className="h-3 w-3 rounded-full bg-emerald-500/80 inline-block" />
                </div>
                <div className="px-6 py-1 bg-slate-800/90 rounded-xs text-[11px] font-mono text-slate-300 border border-slate-700/60 max-w-xs truncate flex items-center gap-2">
                    <span>app.zorafund.com/dashboard</span>
                </div>
                <div className="text-[11px] font-mono text-slate-400 hidden sm:block">
                    LIVE PREVIEW
                </div>
                <div className="w-12 sm:hidden" aria-hidden="true" />
            </div>

            {/* Dashboard Mockup Content — mirrors Dashboard.tsx section order */}
            <div className="p-4 sm:p-8 bg-background space-y-6">
                {/* LEVEL 1: Financial Command Hero replica */}
                <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-5 sm:p-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                        <div className="lg:col-span-7 space-y-3">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                Consolidated Net Position
                            </span>
                            <div className="text-3xl sm:text-5xl font-mono font-bold tracking-tight text-slate-900 tabular-nums">
                                ৳ 24,86,500
                            </div>
                            <div className="h-14 w-full">
                                <svg className="w-full h-full overflow-visible" viewBox="0 0 500 40" preserveAspectRatio="xMidYMid meet">
                                    <line x1="0" y1="20" x2="500" y2="20" stroke="#f1f5f9" strokeDasharray="3 3" />
                                    <path
                                        d="M0 35 L70 30 L140 28 L210 20 L280 22 L350 14 L420 16 L500 4"
                                        fill="none"
                                        stroke="#0f172a"
                                        strokeWidth="3"
                                        strokeLinecap="round"
                                    />
                                    <circle cx="500" cy="4" r="4" fill="#0f172a" />
                                </svg>
                            </div>
                            <div className="flex justify-between text-xs font-mono text-slate-500 border-t border-slate-100 pt-1.5">
                                <span>12-Month Trajectory</span>
                                <span className="text-emerald-800 font-bold">+15.9% YoY</span>
                            </div>
                        </div>

                        <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l-2 border-slate-200 pt-6 lg:pt-0 lg:pl-10 space-y-6">
                            <div className="space-y-1">
                                <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                    Monthly Inflow (Income)
                                </span>
                                <div className="text-2xl font-mono font-bold text-emerald-800 tabular-nums">
                                    ৳ 1,85,000
                                </div>
                            </div>
                            <div className="space-y-1 border-t border-slate-100 pt-4">
                                <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                    Monthly Outflow (Expenses)
                                </span>
                                <div className="text-2xl font-mono font-bold text-slate-700 tabular-nums">
                                    ৳ 1,02,600
                                </div>
                            </div>
                            <div className="space-y-1 border-t border-slate-100 pt-4">
                                <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                    Net Monthly Cashflow
                                </span>
                                <div className="text-xl font-mono font-bold text-slate-900 tabular-nums">
                                    ৳ 82,400 / month
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Action Strip replica */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[
                        { label: 'Record Top-Up', sub: 'Deposit funds', icon: Plus },
                        { label: 'Transfer', sub: 'Between accounts', icon: Send },
                        { label: 'Request', sub: 'Inward funds', icon: ArrowDownLeft },
                        { label: 'Ledger', sub: 'View transactions', icon: Clock },
                    ].map((action, i) => {
                        const Icon = action.icon;
                        return (
                            <div key={i} className="p-4 border border-slate-300 bg-white flex items-center gap-3">
                                <Icon className="h-4 w-4 text-slate-700 shrink-0" />
                                <div className="text-left">
                                    <span className="text-xs font-mono font-bold uppercase tracking-wider block">{action.label}</span>
                                    <span className="text-[10px] text-slate-500">{action.sub}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* LEVEL 2: Cashflow & Wealth Trajectory replica */}
                <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-5 sm:p-8 space-y-4">
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">Cashflow & Wealth Trajectory</h3>
                    <div className="flex items-end gap-1.5 h-28 pt-2">
                        {[38, 52, 45, 60, 55, 70, 66, 78, 74, 88, 84, 96].map((h, i) => (
                            <div key={i} className="flex-1 bg-slate-900/90 rounded-xs" style={{ height: `${h}%` }} />
                        ))}
                    </div>
                    <div className="flex justify-between text-[10px] font-mono text-slate-500 border-t border-slate-100 pt-2">
                        <span>Jan</span>
                        <span>Jun</span>
                        <span>Dec</span>
                    </div>
                </div>

                {/* LEVEL 3: Activity Ledger & Portfolio replica */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 bg-white p-5 border border-slate-200/80 rounded-xs shadow-2xs space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h4 className="font-serif font-bold text-slate-900 text-sm">
                                Recent Transaction Ledger
                            </h4>
                            <span className="text-[11px] font-mono text-slate-500">Audited Activity</span>
                        </div>
                        <div className="space-y-2.5">
                            {[
                                { name: 'Monthly Salary — Grameenphone', meta: 'BRAC Bank • Jan 28', amount: '+৳ 1,85,000', positive: true },
                                { name: 'House Rent — Gulshan', meta: 'Cash • Jan 25', amount: '-৳ 45,000', positive: false },
                                { name: 'IDLC DPS Auto-Debit', meta: 'Fixed Savings • Jan 20', amount: '-৳ 40,000', positive: false },
                                { name: 'DSE Dividend Payout', meta: 'BO Account • Jan 15', amount: '+৳ 12,400', positive: true },
                            ].map((tx, i) => (
                                <div key={i} className="flex items-center justify-between p-2.5 border border-slate-100 rounded-xs">
                                    <div>
                                        <div className="text-xs font-semibold text-slate-900">{tx.name}</div>
                                        <div className="text-[10px] font-mono text-slate-500">{tx.meta}</div>
                                    </div>
                                    <div className={`text-xs font-mono font-bold ${tx.positive ? 'text-emerald-800' : 'text-slate-900'}`}>
                                        {tx.amount}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="lg:col-span-5 bg-white p-5 border border-slate-200/80 rounded-xs shadow-2xs space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h4 className="font-serif font-bold text-slate-900 text-sm">
                                Accounts Portfolio
                            </h4>
                            <span className="text-[11px] font-mono text-slate-500">6 Active Feeds</span>
                        </div>
                        <div className="space-y-2.5">
                            {[
                                { name: 'BRAC Bank (Savings & Salary)', type: 'Bank Account', icon: Landmark, amount: '৳ 6,80,000' },
                                { name: 'City Brokerage (BO Equities)', type: 'BO Stock Account', icon: ArrowUpRight, amount: '৳ 8,40,000' },
                                { name: 'IDLC 5-Year Fixed DPS', type: 'Fixed Savings', icon: Wallet, amount: '৳ 5,00,000' },
                                { name: 'bKash Merchant & Personal', type: 'Mobile Wallet', icon: Smartphone, amount: '৳ 1,40,000' },
                            ].map((acc, i) => {
                                const Icon = acc.icon;
                                return (
                                    <div key={i} className="flex items-center justify-between p-2.5 border border-slate-100 rounded-xs">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-slate-100 text-slate-700 rounded-xs">
                                                <Icon className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <div className="text-xs font-semibold text-slate-900">{acc.name}</div>
                                                <div className="text-[10px] font-mono text-slate-500">{acc.type}</div>
                                            </div>
                                        </div>
                                        <div className="text-xs font-mono font-bold text-slate-900">{acc.amount}</div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* LEVEL 3: Category Breakdown & Wealth Targets replica */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-7 bg-white p-5 border border-slate-200/80 rounded-xs shadow-2xs space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h4 className="font-serif font-bold text-slate-900 text-sm">
                                Expense Category Breakdown
                            </h4>
                            <span className="text-[11px] font-mono text-slate-500">January</span>
                        </div>
                        <div className="space-y-3 pt-1">
                            {[
                                { label: 'Housing & Rent', pct: '31%', color: 'bg-slate-900' },
                                { label: 'Food & Groceries', pct: '22%', color: 'bg-emerald-700' },
                                { label: 'Transport & Utilities', pct: '18%', color: 'bg-amber-600' },
                                { label: 'Investments & DPS', pct: '29%', color: 'bg-rose-600' },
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
                    </div>

                    <div className="lg:col-span-5 bg-white p-5 border border-slate-200/80 rounded-xs shadow-2xs space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <h4 className="font-serif font-bold text-slate-900 text-sm">
                                Wealth Targets
                            </h4>
                            <span className="text-[11px] font-mono text-emerald-700 font-bold">On Track</span>
                        </div>
                        <div className="border border-slate-200 bg-background p-3 space-y-1">
                            <span className="text-[10px] font-mono text-slate-500 uppercase block">Emergency Fund Goal</span>
                            <div className="flex justify-between text-xs font-mono">
                                <span className="font-bold text-slate-900">৳ 4,20,000 / ৳ 6,00,000</span>
                                <span className="text-emerald-800 font-bold">70%</span>
                            </div>
                            <div className="w-full bg-slate-100 h-2 rounded-xs overflow-hidden">
                                <div className="bg-emerald-600 h-full rounded-xs" style={{ width: '70%' }} />
                            </div>
                        </div>
                        <div className="border border-slate-200 bg-background p-3 space-y-1">
                            <span className="text-[10px] font-mono text-slate-500 uppercase block">Outstanding Liabilities</span>
                            <div className="flex justify-between text-xs font-mono">
                                <span className="font-bold text-slate-900">৳ 7,53,500</span>
                                <span className="text-slate-500">3 active</span>
                            </div>
                        </div>
                        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xs text-[11px] font-mono text-emerald-900 flex items-center justify-between">
                            <span>Monthly Net Savings:</span>
                            <span className="font-bold">+৳ 82,400</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
