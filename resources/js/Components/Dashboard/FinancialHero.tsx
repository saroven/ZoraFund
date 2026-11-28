import { memo } from 'react';
import { usePage } from '@inertiajs/react';
import { Plus, Send, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { QuickActionType } from '@/Components/QuickActionModal';
import { useCurrency } from '@/hooks/useCurrency';
import { MotionFadeIn } from '@/Components/Motion/MotionPrimitives';
import { MotionNumberTicker } from '@/Components/Motion/MotionNumberTicker';
import type { GrowthTrendPoint, MonthlyTotals, NetWorthBreakdownItem } from '@/types/dashboard';

interface Props {
    netWorth?: number;
    monthlyTotals?: MonthlyTotals;
    breakdown?: NetWorthBreakdownItem[];
    growthTrend?: GrowthTrendPoint[];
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

function FinancialHero({ netWorth = 0, monthlyTotals = { income: 0, expense: 0, net: 0 }, breakdown = [], growthTrend = [], onQuickAction }: Props) {
    const user = usePage().props.auth.user as any;
    const { format } = useCurrency();
    const totals = monthlyTotals ?? { income: 0, expense: 0, net: 0 };

    const positiveAssets = breakdown.filter((item) => item.total_balance > 0);
    const liabilities = breakdown.filter((item) => item.total_balance < 0);
    const totalPositiveAssets = positiveAssets.reduce((sum, item) => sum + item.total_balance, 0);
    const totalLiabilities = liabilities.reduce((sum, item) => sum + Math.abs(item.total_balance), 0);
    const hasAssets = positiveAssets.length > 0 && totalPositiveAssets > 0;
    const hasLiabilities = liabilities.length > 0 && totalLiabilities > 0;
    const hasBreakdown = hasAssets || hasLiabilities;

    // Build real trajectory coordinates and YoY/period delta only when historical points exist
    const hasTrend = growthTrend.length >= 2;
    let trajectoryPath = '';
    let lastPoint = { x: 500, y: 20 };
    let trendDeltaPct: number | null = null;

    if (hasTrend) {
        const values = growthTrend.map((p) => Number(p.total_net_worth) || 0);
        const minVal = Math.min(...values);
        const maxVal = Math.max(...values);
        const range = maxVal - minVal;

        const coords = values.map((val, idx) => {
            const x = (idx / (values.length - 1)) * 500;
            const y = range === 0 ? 20 : 36 - ((val - minVal) / range) * 32;
            return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
        });

        trajectoryPath = coords
            .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt.x} ${pt.y}`)
            .join(' ');
        lastPoint = coords[coords.length - 1];

        const firstVal = values[0];
        const finalVal = values[values.length - 1];
        if (firstVal !== 0) {
            trendDeltaPct = ((finalVal - firstVal) / Math.abs(firstVal)) * 100;
        }
    }

    return (
        <MotionFadeIn>
            <section className="space-y-6">
                <div className="border border-slate-200 rounded-xl bg-white p-5 sm:p-8 lg:p-10 shadow-xs min-w-0">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start min-w-0">

                    {/* Left: Net Worth Master Metric */}
                    <div className="lg:col-span-7 space-y-3 sm:space-y-4 min-w-0">
                        <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider block">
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
                                {hasAssets && (
                                    <>
                                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                            ASSET ALLOCATION
                                        </span>
                                        <div className="flex h-2 w-full border border-slate-200 rounded-xs overflow-hidden" role="img" aria-label="Asset allocation breakdown">
                                            {positiveAssets.map((item) => {
                                                const pct = (item.total_balance / totalPositiveAssets) * 100;
                                                const color = TYPE_COLORS[item.type] || TYPE_COLORS.other;
                                                return (
                                                    <div
                                                        key={item.type}
                                                        className="h-full transition-all duration-500"
                                                        style={{ width: `${Math.max(0, Math.min(100, pct))}%`, backgroundColor: color }}
                                                        title={`${TYPE_LABELS[item.type] || item.type}: ${pct.toFixed(1)}%`}
                                                    />
                                                );
                                            })}
                                        </div>
                                        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                                            {positiveAssets.map((item) => {
                                                const pct = (item.total_balance / totalPositiveAssets) * 100;
                                                const color = TYPE_COLORS[item.type] || TYPE_COLORS.other;
                                                return (
                                                    <div key={item.type} className="flex items-center gap-1.5">
                                                        <span className="h-2 w-2 shrink-0 border border-slate-900/20" style={{ backgroundColor: color }} />
                                                        <span className="text-[10px] font-mono font-bold text-slate-700">{TYPE_LABELS[item.type] || item.type}</span>
                                                        <span className="text-[10px] font-mono text-slate-600 tabular-nums">{format(item.total_balance)}</span>
                                                        <span className="text-[10px] font-mono text-slate-600 tabular-nums">{pct.toFixed(0)}%</span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </>
                                )}

                                {hasLiabilities && (
                                    <div className="flex flex-wrap items-center gap-2 pt-1">
                                        <span className="text-[10px] font-mono font-bold text-rose-700 uppercase tracking-wider">
                                            Liabilities:
                                        </span>
                                        {liabilities.map((item) => (
                                            <span
                                                key={item.type}
                                                className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-mono text-rose-800 tabular-nums"
                                            >
                                                <span className="font-bold">{TYPE_LABELS[item.type] || item.type}</span>
                                                <span>-{format(Math.abs(item.total_balance))}</span>
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Trajectory Graph or Balance Sheet Position */}
                        {hasTrend ? (
                            <div className="pt-3 space-y-2">
                                <div className="w-full aspect-[500/40]">
                                    <svg role="img" aria-label="Net worth trajectory graph" className="w-full h-full overflow-visible" viewBox="0 0 500 40" preserveAspectRatio="xMidYMid meet">
                                        <line x1="0" y1="20" x2="500" y2="20" stroke="#f1f5f9" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
                                        <path
                                            d={trajectoryPath}
                                            fill="none"
                                            stroke="#0f172a"
                                            strokeWidth="3"
                                            strokeLinecap="round"
                                            vectorEffect="non-scaling-stroke"
                                        />
                                        <circle cx={lastPoint.x} cy={lastPoint.y} r="4" fill="#0f172a" />
                                    </svg>
                                </div>
                                <div className="flex justify-between text-xs font-mono text-slate-600 border-t border-slate-100 pt-1.5">
                                    <span>NET WORTH TRAJECTORY ({growthTrend.length} SNAPSHOTS)</span>
                                    {trendDeltaPct !== null ? (
                                        <span className={`font-bold tabular-nums ${trendDeltaPct >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                                            {trendDeltaPct >= 0 ? '+' : ''}{trendDeltaPct.toFixed(1)}%
                                        </span>
                                    ) : (
                                        <span className="text-slate-600 font-bold">—</span>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-slate-600">
                                <div className="flex items-center gap-4">
                                    <span>
                                        GROSS ASSETS <strong className="text-slate-900 tabular-nums">{format(totalPositiveAssets)}</strong>
                                    </span>
                                    <span>
                                        LIABILITIES <strong className="text-rose-700 tabular-nums">{format(totalLiabilities)}</strong>
                                    </span>
                                </div>
                                <span className="text-[11px] text-slate-500">Current balance sheet snapshot</span>
                            </div>
                        )}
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
