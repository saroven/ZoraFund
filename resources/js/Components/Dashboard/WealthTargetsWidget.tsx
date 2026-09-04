import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight, CreditCard, Target } from 'lucide-react';

interface Props {
    goalsSummary: any;
    debtSummary: any;
    recentDebts?: any[];
    recentGoals?: any[];
}

export default function WealthTargetsWidget({ goalsSummary, debtSummary, recentDebts = [], recentGoals = [] }: Props) {
    const [activeTab, setActiveTab] = useState<'debts' | 'goals'>('debts');

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val || 0);
    };

    const totalLiabilities = debtSummary?.total_liabilities || 0;
    const monthlyMinimums = debtSummary?.monthly_minimums || 0;
    const activeDebtsCount = debtSummary?.active_debts || 0;
    const weightedApr = debtSummary?.weighted_apr || 0;

    const overallSaved = goalsSummary?.total_saved || 0;
    const overallProgress = goalsSummary?.overall_progress || 0;
    const activeGoalsCount = goalsSummary?.active || 0;

    return (
        <div className="border-2 border-slate-900 bg-white p-6 space-y-4 h-full flex flex-col justify-between font-sans">
            <div>
                {/* Header with Tab Switcher */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 gap-2">
                    <div className="flex items-center gap-1.5 font-mono text-xs">
                        <button
                            type="button"
                            onClick={() => setActiveTab('debts')}
                            className={`px-2.5 py-1 font-bold uppercase transition-colors cursor-pointer border ${
                                activeTab === 'debts'
                                    ? 'border-slate-900 bg-slate-900 text-white'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                            }`}
                        >
                            Liabilities
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('goals')}
                            className={`px-2.5 py-1 font-bold uppercase transition-colors cursor-pointer border ${
                                activeTab === 'goals'
                                    ? 'border-slate-900 bg-slate-900 text-white'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                            }`}
                        >
                            Goals
                        </button>
                    </div>

                    <Link
                        href={activeTab === 'debts' ? route('debts.index') : route('goals.index')}
                        className="text-xs font-mono font-bold text-slate-900 uppercase hover:underline flex items-center gap-1 shrink-0"
                    >
                        View All <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>

                {activeTab === 'debts' ? (
                    <div className="mt-4 space-y-4">
                        <div className="flex items-baseline justify-between">
                            <span className="text-xs font-mono text-slate-500 uppercase">Active Liabilities</span>
                            <span className="font-mono text-2xl font-bold text-rose-800 tabular-nums">
                                {formatCurrency(totalLiabilities)}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="border border-slate-200 bg-background p-3 space-y-1">
                                <span className="text-[10px] font-mono text-slate-500 uppercase block">Monthly Minimums</span>
                                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums block">
                                    {formatCurrency(monthlyMinimums)}
                                </span>
                            </div>
                            <div className="border border-slate-200 bg-background p-3 space-y-1">
                                <span className="text-[10px] font-mono text-slate-500 uppercase block">Weighted APR</span>
                                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums block">
                                    {weightedApr}%
                                </span>
                            </div>
                        </div>

                        {/* Recent Liabilities Preview List */}
                        <div className="space-y-2 pt-2 border-t border-slate-200">
                            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">LIABILITY BREAKDOWN</span>
                            {recentDebts && recentDebts.length > 0 ? (
                                <div className="space-y-2">
                                    {recentDebts.map((debt: any) => (
                                        <div key={debt.id} className="border border-slate-200 bg-background p-2.5 flex items-center justify-between font-mono text-xs">
                                            <div>
                                                <span className="font-bold text-slate-900 block font-serif text-sm">{debt.name}</span>
                                                <span className="text-[10px] text-slate-500 block uppercase">{debt.lender_name || debt.type}</span>
                                            </div>
                                            <div className="text-right">
                                                <span className="font-bold text-rose-800 tabular-nums block">{formatCurrency(debt.current_balance)}</span>
                                                <span className="text-[10px] text-slate-500 block">{debt.interest_rate ? `${debt.interest_rate}% APR` : '0% Interest'}</span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-4 text-center text-xs font-mono text-slate-500 border border-dashed border-slate-300 bg-background">
                                    No active liabilities recorded.
                                </div>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="mt-4 space-y-4">
                        <div className="flex items-baseline justify-between">
                            <span className="text-xs font-mono text-slate-500 uppercase">Total Saved</span>
                            <span className="font-mono text-2xl font-bold text-emerald-900 tabular-nums">
                                {formatCurrency(overallSaved)}
                            </span>
                        </div>

                        <div className="space-y-2">
                            <div className="flex items-center justify-between text-xs font-mono">
                                <span className="text-slate-500 uppercase">Overall Progress</span>
                                <span className="font-bold text-slate-900">{overallProgress}%</span>
                            </div>
                            <div className="w-full bg-slate-200 h-2 border border-slate-300">
                                <div
                                    className="bg-slate-900 h-full transition-all duration-500"
                                    style={{ width: `${Math.min(100, overallProgress)}%` }}
                                />
                            </div>
                        </div>

                        {/* Recent Goals Preview List */}
                        <div className="space-y-2 pt-2 border-t border-slate-200">
                            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">GOAL BREAKDOWN</span>
                            {recentGoals && recentGoals.length > 0 ? (
                                <div className="space-y-2">
                                    {recentGoals.map((goal: any) => {
                                        const progress = Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100));
                                        return (
                                            <div key={goal.id} className="border border-slate-200 bg-background p-2.5 space-y-1 font-mono text-xs">
                                                <div className="flex items-center justify-between">
                                                    <span className="font-bold text-slate-900 font-serif text-sm">{goal.title || goal.name}</span>
                                                    <span className="font-bold text-slate-900 tabular-nums">{progress}%</span>
                                                </div>
                                                <div className="w-full bg-slate-200 h-1.5 border border-slate-300">
                                                    <div className="bg-slate-900 h-full transition-all duration-300" style={{ width: `${progress}%` }} />
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="py-4 text-center text-xs font-mono text-slate-500 border border-dashed border-slate-300 bg-background">
                                    No active goals recorded.
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between font-mono text-xs text-slate-500 mt-4">
                {activeTab === 'debts' ? (
                    <>
                        <span className="flex items-center gap-1.5">
                            <CreditCard className="h-3.5 w-3.5 text-slate-600" />
                            <span>{activeDebtsCount} Active {activeDebtsCount === 1 ? 'Liability' : 'Liabilities'}</span>
                        </span>
                        <Link
                            href={route('debts.index')}
                            className="font-bold text-slate-900 uppercase hover:underline"
                        >
                            Pay Down →
                        </Link>
                    </>
                ) : (
                    <>
                        <span className="flex items-center gap-1.5">
                            <Target className="h-3.5 w-3.5 text-slate-600" />
                            <span>{activeGoalsCount} Active {activeGoalsCount === 1 ? 'Goal' : 'Goals'}</span>
                        </span>
                        <Link
                            href={route('goals.index')}
                            className="font-bold text-slate-900 uppercase hover:underline"
                        >
                            + Deposit →
                        </Link>
                    </>
                )}
            </div>
        </div>
    );
}
