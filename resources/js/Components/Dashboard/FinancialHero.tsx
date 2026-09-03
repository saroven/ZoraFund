import { Plus, Send, ArrowDownLeft, ArrowUpRight, TrendingUp, TrendingDown, Wallet } from 'lucide-react';
import { QuickActionType } from '@/Components/QuickActionModal';

interface Props {
    netWorth: number;
    monthlyTotals: {
        income: number;
        expense: number;
        net: number;
    };
    onQuickAction: (type: QuickActionType) => void;
}

export default function FinancialHero({ netWorth, monthlyTotals, onQuickAction }: Props) {
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val);
    };

    const savingsRate = monthlyTotals.income > 0 
        ? Math.max(0, Math.round((monthlyTotals.net / monthlyTotals.income) * 100))
        : 0;

    return (
        <section className="bg-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-md relative overflow-hidden">
            {/* Subtle aesthetic backdrop glow */}
            <div className="absolute -top-24 -right-24 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                {/* Primary Financial Position (Net Worth) */}
                <div className="lg:col-span-7 space-y-4">
                    <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded-full bg-slate-800 text-indigo-400 text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5">
                            <Wallet className="h-3.5 w-3.5" /> Total Net Position
                        </span>
                        <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                            <TrendingUp className="h-3.5 w-3.5" /> +12.5% this month
                        </span>
                    </div>

                    <div>
                        <p className="text-xs font-medium text-slate-400 uppercase tracking-widest">Total Net Worth</p>
                        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white font-mono tracking-tight tabular-nums mt-1">
                            {formatCurrency(netWorth)}
                        </h2>
                    </div>

                    {/* Quick Action Pills */}
                    <div className="pt-2 flex flex-wrap items-center gap-2.5">
                        <button
                            onClick={() => onQuickAction('topup')}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs active:scale-95"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Top Up</span>
                        </button>

                        <button
                            onClick={() => onQuickAction('transfer')}
                            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-xs active:scale-95"
                        >
                            <Send className="h-4 w-4" />
                            <span>Transfer</span>
                        </button>

                        <button
                            onClick={() => onQuickAction('request')}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer border border-slate-700/80 active:scale-95"
                        >
                            <ArrowDownLeft className="h-4 w-4 text-blue-400" />
                            <span>Request</span>
                        </button>

                        <button
                            onClick={() => onQuickAction('transaction')}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer border border-slate-700/80 active:scale-95"
                        >
                            <ArrowUpRight className="h-4 w-4 text-rose-400" />
                            <span>Add Txn</span>
                        </button>
                    </div>
                </div>

                {/* Secondary Velocity Strip (Monthly Metrics) */}
                <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-6 lg:pt-0 lg:border-l border-slate-800/80 lg:pl-8">
                    <div className="bg-slate-800/60 rounded-2xl p-4 border border-slate-800">
                        <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-semibold mb-1">
                            <TrendingUp className="h-3.5 w-3.5" />
                            <span>Income</span>
                        </div>
                        <p className="text-lg font-bold font-mono text-white tabular-nums">
                            {formatCurrency(monthlyTotals.income)}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">This month</p>
                    </div>

                    <div className="bg-slate-800/60 rounded-2xl p-4 border border-slate-800">
                        <div className="flex items-center gap-1.5 text-xs text-rose-400 font-semibold mb-1">
                            <TrendingDown className="h-3.5 w-3.5" />
                            <span>Expenses</span>
                        </div>
                        <p className="text-lg font-bold font-mono text-white tabular-nums">
                            {formatCurrency(monthlyTotals.expense)}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">This month</p>
                    </div>

                    <div className="bg-slate-800/60 rounded-2xl p-4 border border-slate-800">
                        <div className="flex items-center justify-between text-xs text-indigo-400 font-semibold mb-1">
                            <span>Savings Rate</span>
                            <span className="text-[11px] font-bold text-white bg-indigo-600/40 px-1.5 py-0.5 rounded-md">
                                {savingsRate}%
                            </span>
                        </div>
                        <p className="text-lg font-bold font-mono text-white tabular-nums">
                            {formatCurrency(monthlyTotals.net)}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-1">Net cashflow</p>
                    </div>
                </div>
            </div>
        </section>
    );
}
