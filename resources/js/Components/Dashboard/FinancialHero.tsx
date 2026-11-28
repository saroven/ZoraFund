import { memo } from 'react';
import { usePage } from '@inertiajs/react';
import { Plus, Send, ArrowDownLeft, Clock, ArrowUpRight } from 'lucide-react';
import { QuickActionType } from '@/Components/QuickActionModal';
import { useCurrency } from '@/hooks/useCurrency';
import { MotionFadeIn } from '@/Components/Motion/MotionPrimitives';
import { MotionNumberTicker } from '@/Components/Motion/MotionNumberTicker';
import type { MonthlyTotals, NetWorthBreakdownItem } from '@/types/dashboard';

interface Props {
    netWorth?: number;
    monthlyTotals?: MonthlyTotals;
    breakdown?: NetWorthBreakdownItem[];
    onQuickAction: (type: QuickActionType) => void;
}

const TYPE_LABELS: Record<string, string> = {
    bank: 'Bank',
    wallet: 'E-Wallet',
    cash: 'Cash',
    investment: 'Investment',
    credit_card: 'Credit Card',
    other: 'Other',
};

const TYPE_COLORS: Record<string, string> = {
    bank: '#0f172a',
    wallet: '#334155',
    cash: '#475569',
    investment: '#64748b',
    credit_card: '#94a3b8',
    other: '#cbd5e1',
};

function FinancialHero({ netWorth = 0, monthlyTotals = { income: 0, expense: 0, net: 0 }, breakdown = [], onQuickAction }: Props) {
    const user = usePage().props.auth.user as any;
    const { format } = useCurrency();
    const absNetWorth = Math.abs(netWorth ?? 0);
    const hasBreakdown = breakdown.length > 0 && absNetWorth > 0;
    const totals = monthlyTotals ?? { income: 0, expense: 0, net: 0 };

    return (
        <MotionFadeIn>
            <section className="space-y-6">
                <div className="border border-slate-200 rounded-xl bg-white p-5 sm:p-8 lg:p-10 shadow-xs min-w-0">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start min-w-0">

                    {/* Left: Net Worth Master Metric */}
                    <div className="lg:col-span-7 space-y-3 sm:space-y-4 min-w-0">
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                            Net Worth
                        </span>
                        <div className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-slate-900 tabular-nums break-words sm:break-normal">
                            <MotionNumberTicker value={netWorth} formatFn={format} />
                        </div>
                        <p className="text-xs text-slate-500 font-sans">
                            Personal balance sheet for <strong className="text-slate-900">{user?.name ?? 'your accounts'}</strong>
                        </p>

                        {/* Asset Allocation Bar */}
                        {hasBreakdown && (
                            <div className="pt-4 space-y-3">
                                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                    ASSET ALLOCATION
                                </span>
                                <div className="flex h-2 w-full border border-slate-200" role="img" aria-label="Asset allocation breakdown">
                                    {breakdown.map((item) => {
                                        const pct = (item.total_balance / absNetWorth) * 100;
                                        const color = TYPE_COLORS[item.type] || TYPE_COLORS.other;
                                        return (
                                            <div
                                                key={item.type}
                                                className="h-full transition-all duration-500"
                                                style={{ width: `${Math.min(100, pct)}%`, backgroundColor: color }}
                                                title={`${TYPE_LABELS[item.type] || item.type}: ${pct.toFixed(1)}%`}
                                            />
                                        );
                                    })}
                                </div>
                                <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                                    {breakdown.map((item) => {
                                        const pct = (item.total_balance / absNetWorth) * 100;
                                        const color = TYPE_COLORS[item.type] || TYPE_COLORS.other;
                                        return (
                                            <div key={item.type} className="flex items-center gap-1.5">
                                                <span className="h-2 w-2 shrink-0 border border-slate-900/20" style={{ backgroundColor: color }} />
                                                <span className="text-[10px] font-mono font-bold text-slate-700">{TYPE_LABELS[item.type] || item.type}</span>
                                                <span className="text-[10px] font-mono text-slate-500 tabular-nums">{format(item.total_balance)}</span>
                                                <span className="text-[10px] font-mono text-slate-400 tabular-nums">{pct.toFixed(0)}%</span>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Trajectory Graph Line */}
                        <div className="pt-3 space-y-2">
                            <div className="w-full aspect-[500/40]">
                                <svg role="img" aria-label="12-month net worth trajectory graph" className="w-full h-full overflow-visible" viewBox="0 0 500 40" preserveAspectRatio="xMidYMid meet">
                                    <line x1="0" y1="20" x2="500" y2="20" stroke="#f1f5f9" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                                    <path
                                        d="M0 35 L70 30 L140 28 L210 20 L280 22 L350 14 L420 16 L500 4"
                                        fill="none"
                                        stroke="#0f172a"
                                        strokeWidth="3"
                                        strokeLinecap="round"
                                        vectorEffect="non-scaling-stroke"
                                    />
                                    <circle cx="500" cy="4" r="4" fill="#0f172a" />
                                </svg>
                            </div>
                            <div className="flex justify-between text-xs font-mono text-slate-500 border-t border-slate-100 pt-1.5">
                                <span>12-MONTH TRAJECTORY</span>
                                <span className="text-emerald-800 font-bold">+15.9% YoY</span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Income / Expense / Cashflow Breakdown */}
                    <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l-2 border-slate-200 pt-6 lg:pt-0 lg:pl-10 space-y-6">
                        <div className="space-y-1">
                            <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                MONTHLY INFLOW (INCOME)
                            </span>
                            <div className="text-2xl font-mono font-bold text-emerald-800 tabular-nums">
                                {format(totals.income)}
                            </div>
                        </div>

                        <div className="space-y-1 border-t border-slate-100 pt-4">
                            <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                MONTHLY OUTFLOW (EXPENSES)
                            </span>
                            <div className="text-2xl font-mono font-bold text-slate-700 tabular-nums">
                                {format(totals.expense)}
                            </div>
                        </div>

                        <div className="space-y-1 border-t border-slate-100 pt-4">
                            <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                NET MONTHLY CASHFLOW
                            </span>
                            <div className="text-xl font-mono font-bold text-slate-900 tabular-nums">
                                {format(totals.net)} / month
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            {/* Restrained Operations & Quick Action Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <button
                    onClick={() => onQuickAction('topup')}
                    className="p-4 border border-slate-300 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-900 transition-colors flex items-center gap-3 cursor-pointer"
                >
                    <Plus className="h-4 w-4 text-emerald-800 shrink-0" />
                    <div className="text-left">
                        <span className="text-xs font-mono font-bold uppercase tracking-wider block">Record Top-Up</span>
                        <span className="text-[10px] text-slate-500">Deposit funds</span>
                    </div>
                </button>

                <button
                    onClick={() => onQuickAction('transfer')}
                    className="p-4 border border-slate-300 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-900 transition-colors flex items-center gap-3 cursor-pointer"
                >
                    <Send className="h-4 w-4 text-slate-700 shrink-0" />
                    <div className="text-left">
                        <span className="text-xs font-mono font-bold uppercase tracking-wider block">Transfer</span>
                        <span className="text-[10px] text-slate-500">Between accounts</span>
                    </div>
                </button>

                <button
                    onClick={() => onQuickAction('income')}
                    className="p-4 border border-slate-300 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-900 transition-colors flex items-center gap-3 cursor-pointer"
                >
                    <ArrowDownLeft className="h-4 w-4 text-blue-700 shrink-0" />
                    <div className="text-left">
                        <span className="text-xs font-mono font-bold uppercase tracking-wider block">Record Income</span>
                        <span className="text-[10px] text-slate-500">Log earnings</span>
                    </div>
                </button>

                <button
                    onClick={() => onQuickAction('expense')}
                    className="p-4 border border-slate-300 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-900 transition-colors flex items-center gap-3 cursor-pointer"
                >
                    <ArrowUpRight className="h-4 w-4 text-rose-700 shrink-0" />
                    <div className="text-left">
                        <span className="text-xs font-mono font-bold uppercase tracking-wider block">Record Expense</span>
                        <span className="text-[10px] text-slate-500">Log spending</span>
                    </div>
                </button>
            </div>
        </section>
        </MotionFadeIn>
    );
}

export default memo(FinancialHero);
