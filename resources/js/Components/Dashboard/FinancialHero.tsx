import { useState } from 'react';
import { usePage } from '@inertiajs/react';
import { Plus, Send, ArrowDownLeft, Clock, Wifi, TrendingUp, TrendingDown, Wallet, ShieldCheck } from 'lucide-react';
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
    const user = usePage().props.auth.user;

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val);
    };

    // Daily limit mock calculation based on expenses
    const dailySpent = Math.min(20000, Math.round(monthlyTotals.expense / 30) || 2500);
    const dailyLimit = 20000;
    const dailyPercent = Math.min(100, Math.round((dailySpent / dailyLimit) * 100));

    return (
        <section className="space-y-6">
            {/* Top Primary Grid: Digital Credit/Account Card + Quick Actions + Daily Limit */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
                {/* Digital Account Card (Primary Identity) */}
                <div className="md:col-span-5 lg:col-span-4 bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl p-6 shadow-md relative overflow-hidden flex flex-col justify-between min-h-[200px]">
                    <div className="absolute -top-16 -right-16 w-48 h-48 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />
                    
                    {/* Top Row: Brand & Contactless Icon */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-md bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 font-bold text-xs">
                                P
                            </div>
                            <span className="text-xs font-bold tracking-wider text-slate-300 uppercase">PWMS Premier</span>
                        </div>
                        <Wifi className="h-5 w-5 text-indigo-300 rotate-90" />
                    </div>

                    {/* Middle Row: Card Holder & Balance */}
                    <div className="my-4">
                        <p className="text-[11px] font-medium text-slate-400 uppercase tracking-widest">Main Balance</p>
                        <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-sans tabular-nums tracking-tight mt-0.5">
                            {formatCurrency(netWorth)}
                        </h2>
                        <p className="text-xs font-semibold text-slate-300 mt-1">{user.name}</p>
                    </div>

                    {/* Bottom Row: Card Details */}
                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-700/60">
                        <div>
                            <span className="block text-slate-500 uppercase">EXP</span>
                            <span className="font-mono text-slate-300 font-bold">08/30</span>
                        </div>
                        <div>
                            <span className="block text-slate-500 uppercase">CVV</span>
                            <span className="font-mono text-slate-300 font-bold">771</span>
                        </div>
                        <div className="flex items-center gap-1 text-emerald-400 font-bold">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>Active Card</span>
                        </div>
                    </div>
                </div>

                {/* Quick Actions Grid */}
                <div className="md:col-span-7 lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                    <div>
                        <h3 className="text-sm font-bold text-slate-900 tracking-tight">Quick Operations</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Instant transfers, top ups, and request actions</p>
                    </div>

                    <div className="grid grid-cols-4 gap-3 my-4">
                        <button
                            onClick={() => onQuickAction('topup')}
                            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-100 hover:border-emerald-200 transition-all cursor-pointer group"
                        >
                            <div className="h-9 w-9 rounded-xl bg-emerald-100/80 text-emerald-600 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                                <Plus className="h-4 w-4" />
                            </div>
                            <span className="text-xs font-bold">Top Up</span>
                        </button>

                        <button
                            onClick={() => onQuickAction('transfer')}
                            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-100 hover:border-indigo-200 transition-all cursor-pointer group"
                        >
                            <div className="h-9 w-9 rounded-xl bg-indigo-100/80 text-indigo-600 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                                <Send className="h-4 w-4" />
                            </div>
                            <span className="text-xs font-bold">Transfer</span>
                        </button>

                        <button
                            onClick={() => onQuickAction('request')}
                            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-100 hover:border-blue-200 transition-all cursor-pointer group"
                        >
                            <div className="h-9 w-9 rounded-xl bg-blue-100/80 text-blue-600 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                                <ArrowDownLeft className="h-4 w-4" />
                            </div>
                            <span className="text-xs font-bold">Request</span>
                        </button>

                        <button
                            onClick={() => onQuickAction('transaction')}
                            className="flex flex-col items-center justify-center p-3 rounded-2xl bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-100 hover:border-rose-200 transition-all cursor-pointer group"
                        >
                            <div className="h-9 w-9 rounded-xl bg-rose-100/80 text-rose-600 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                                <Clock className="h-4 w-4" />
                            </div>
                            <span className="text-xs font-bold">History</span>
                        </button>
                    </div>

                    <div className="text-[11px] text-slate-400 flex items-center justify-between border-t border-slate-100 pt-2">
                        <span>Secured 256-bit encryption</span>
                        <span className="font-semibold text-indigo-600">Zero fees</span>
                    </div>
                </div>

                {/* Daily Spending Limit Widget */}
                <div className="md:col-span-12 lg:col-span-3 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-slate-900 tracking-tight">Daily Limit</h3>
                        <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                            {dailyPercent}%
                        </span>
                    </div>

                    <div className="my-3">
                        <p className="text-xl font-extrabold text-slate-900 tabular-nums font-sans">
                            {formatCurrency(dailySpent)}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                            spent of {formatCurrency(dailyLimit)}
                        </p>
                    </div>

                    <div className="space-y-1.5">
                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                            <div
                                className="bg-gradient-to-r from-emerald-500 to-indigo-600 h-full rounded-full transition-all duration-500"
                                style={{ width: `${dailyPercent}%` }}
                            />
                        </div>
                        <p className="text-[10px] text-slate-400 text-right">Resets at midnight</p>
                    </div>
                </div>
            </div>

            {/* Key Metric Strip: Income, Expense, Savings Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* Total Income */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                            <div className="p-1 rounded-md bg-emerald-50 text-emerald-600">
                                <TrendingUp className="h-3.5 w-3.5" />
                            </div>
                            <span>Total Income</span>
                        </div>
                        <p className="text-xl font-bold text-slate-900 tabular-nums font-sans">
                            {formatCurrency(monthlyTotals.income)}
                        </p>
                    </div>
                    <span className="px-2 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center gap-0.5">
                        +17.8%
                    </span>
                </div>

                {/* Total Expense */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                            <div className="p-1 rounded-md bg-rose-50 text-rose-600">
                                <TrendingDown className="h-3.5 w-3.5" />
                            </div>
                            <span>Total Expense</span>
                        </div>
                        <p className="text-xl font-bold text-slate-900 tabular-nums font-sans">
                            {formatCurrency(monthlyTotals.expense)}
                        </p>
                    </div>
                    <span className="px-2 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-0.5">
                        -1.78%
                    </span>
                </div>

                {/* Total Savings */}
                <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 mb-1">
                            <div className="p-1 rounded-md bg-indigo-50 text-indigo-600">
                                <Wallet className="h-3.5 w-3.5" />
                            </div>
                            <span>Total Savings</span>
                        </div>
                        <p className="text-xl font-bold text-slate-900 tabular-nums font-sans">
                            {formatCurrency(monthlyTotals.net)}
                        </p>
                    </div>
                    <span className="px-2 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold flex items-center gap-0.5">
                        +12.4%
                    </span>
                </div>
            </div>
        </section>
    );
}
