import { Plus, Send, ArrowDownLeft, ArrowUpRight, TrendingUp, Wallet } from 'lucide-react';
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

    return (
        <section className="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 shadow-md relative overflow-hidden">
            <div className="relative z-10 space-y-6">
                {/* Header label & status indicator */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-slate-800 text-indigo-400">
                            <Wallet className="h-4 w-4" />
                        </span>
                        <span className="text-xs font-semibold text-slate-400 tracking-wide uppercase">
                            Total Financial Position
                        </span>
                    </div>

                    <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
                        <TrendingUp className="h-3.5 w-3.5" />
                        <span>+12.5% vs last month</span>
                    </div>
                </div>

                {/* Primary Dominant Net Worth Number (Clean Sans-Serif with tabular-nums) */}
                <div>
                    <h2 className="text-4xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight tabular-nums font-sans">
                        {formatCurrency(netWorth)}
                    </h2>
                </div>

                {/* Subordinate Secondary Cashflow Velocity Summary (Calm inline text strip) */}
                <div className="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4 text-xs">
                    <div className="flex flex-wrap items-center gap-6 sm:gap-8 text-slate-300">
                        <div className="flex items-center gap-2">
                            <span className="text-slate-400 font-medium">Income:</span>
                            <span className="font-bold text-emerald-400 tabular-nums font-sans">
                                +{formatCurrency(monthlyTotals.income)}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-slate-400 font-medium">Expenses:</span>
                            <span className="font-bold text-rose-400 tabular-nums font-sans">
                                -{formatCurrency(monthlyTotals.expense)}
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="text-slate-400 font-medium">Net Savings:</span>
                            <span className="font-bold text-indigo-300 tabular-nums font-sans">
                                {formatCurrency(monthlyTotals.net)}
                            </span>
                        </div>
                    </div>

                    {/* Quick Action Triggers */}
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => onQuickAction('topup')}
                            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs active:scale-95"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Top Up</span>
                        </button>

                        <button
                            onClick={() => onQuickAction('transfer')}
                            className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs active:scale-95"
                        >
                            <Send className="h-3.5 w-3.5" />
                            <span>Transfer</span>
                        </button>

                        <button
                            onClick={() => onQuickAction('request')}
                            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer active:scale-95"
                        >
                            <ArrowDownLeft className="h-3.5 w-3.5 text-blue-400" />
                            <span>Request</span>
                        </button>

                        <button
                            onClick={() => onQuickAction('transaction')}
                            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer active:scale-95"
                        >
                            <ArrowUpRight className="h-3.5 w-3.5 text-rose-400" />
                            <span>Txn</span>
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
