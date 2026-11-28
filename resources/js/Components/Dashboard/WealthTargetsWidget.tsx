import { memo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight, CreditCard, Target } from 'lucide-react';
import { formatNullablePercent } from '@/lib/formatters';
import { useCurrency } from '@/hooks/useCurrency';
import { WidgetRow } from '@/Components/Dashboard/WidgetParts';
import type { DebtSummary, GoalsSummary, RecentDebt, RecentGoal } from '@/types/dashboard';

interface Props {
    goalsSummary?: GoalsSummary;
    debtSummary?: DebtSummary;
    recentDebts?: RecentDebt[];
    recentGoals?: RecentGoal[];
}

function WealthTargetsWidget({ goalsSummary, debtSummary, recentDebts = [], recentGoals = [] }: Props) {
    const { format, formatNullable } = useCurrency();
    const [activeTab, setActiveTab] = useState<'debts' | 'goals'>('debts');

    const totalLiabilities = debtSummary?.total_liabilities || 0;
    const monthlyMinimums = debtSummary?.monthly_minimums || 0;
    const activeDebtsCount = debtSummary?.active_debts || 0;
    const weightedApr = debtSummary?.weighted_apr || 0;

    const overallSaved = goalsSummary?.total_saved || 0;
    const overallTarget = goalsSummary?.total_target || 0;
    const overallProgress = goalsSummary?.overall_progress || 0;
    const activeGoalsCount = goalsSummary?.active || 0;

    return (
        <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-6 space-y-4 h-full flex flex-col justify-between font-sans">
            <div>
                {/* Header with Tab Switcher */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 gap-2">
                    <div className="flex items-center p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs">
                        <button
                            type="button"
                            onClick={() => setActiveTab('debts')}
                            aria-pressed={activeTab === 'debts'}
                            className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                                activeTab === 'debts'
                                    ? 'bg-slate-900 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Loans
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('goals')}
                            aria-pressed={activeTab === 'goals'}
                            className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                                activeTab === 'goals'
                                    ? 'bg-slate-900 text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            Goals
                        </button>
                    </div>

                    <Link
                        href={activeTab === 'debts' ? route('debts.index') : route('goals.index')}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 shrink-0"
                    >
                        View All <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                </div>

                {activeTab === 'debts' ? (
                    <div className="mt-4 space-y-4">
                        <div className="flex items-baseline justify-between">
                            <span className="text-xs font-medium text-slate-500">Active Loans</span>
                            <span className="text-2xl font-bold text-rose-700 tabular-nums">
                                {format(totalLiabilities)}
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1">
                                <span className="text-[11px] font-medium text-slate-500 block">Monthly Minimums</span>
                                <span className="text-sm font-bold text-slate-900 tabular-nums block">
                                    {format(monthlyMinimums)}
                                </span>
                            </div>
                            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1">
                                <span className="text-[11px] font-medium text-slate-500 block">Weighted APR</span>
                                <span className="text-sm font-bold text-slate-900 tabular-nums block">
                                    {weightedApr}%
                                </span>
                            </div>
                        </div>

                        {/* Recent Liabilities Preview List */}
                        <div className="space-y-2 pt-2 border-t border-slate-200">
                            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">LIABILITY BREAKDOWN</span>
                            {recentDebts && recentDebts.length > 0 ? (
                                <div className="space-y-2">
                                    {recentDebts.map((debt: RecentDebt) => (
                                        <WidgetRow
                                            key={debt.id}
                                            label={debt.name}
                                            meta={debt.lender_name || debt.type}
                                            value={formatNullable(debt.current_balance)}
                                            sub={debt.interest_rate != null ? (Number(debt.interest_rate) === 0 ? '0% Interest' : `${debt.interest_rate}% APR`) : '—'}
                                            valueTone="text-rose-800"
                                            bar={{ pct: debt.payoff_percentage ?? 0, colorClass: 'bg-rose-600' }}
                                            barLabel={`${debt.name} payoff progress`}
                                        />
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
                                {format(overallSaved)}
                            </span>
                        </div>

                        <div className="border border-slate-200 bg-background p-3 space-y-2">
                            <div className="flex items-center justify-between text-xs font-mono">
                                <span className="text-slate-500 uppercase">Overall Progress</span>
                                <span className="font-bold text-slate-900 tabular-nums">{overallProgress}%</span>
                            </div>
                            <div
                                className="w-full bg-slate-100 h-2 border border-slate-300"
                                role="progressbar"
                                aria-valuenow={Math.min(100, Math.round(overallProgress))}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label="Overall savings goal progress"
                            >
                                <div
                                    className="bg-emerald-600 h-full transition-all duration-500"
                                    style={{ width: `${Math.min(100, overallProgress)}%` }}
                                />
                            </div>
                            <div className="flex justify-between text-[10px] font-mono text-slate-500">
                                <span>{format(overallSaved)} saved</span>
                                <span>{format(Math.max(0, overallTarget - overallSaved))} to go</span>
                            </div>
                        </div>

                        {/* Recent Goals Preview List */}
                        <div className="space-y-2 pt-2 border-t border-slate-200">
                            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">GOAL BREAKDOWN</span>
                            {recentGoals && recentGoals.length > 0 ? (
                                <div className="space-y-2">
                                    {recentGoals.map((goal: RecentGoal) => {
                                        const progress = goal.progress_percentage ?? 0;
                                        const remaining = goal.remaining_amount;
                                        const overdue = goal.is_overdue;
                                        const timing = overdue
                                            ? 'Overdue'
                                            : goal.days_remaining != null
                                              ? `${goal.days_remaining} days left`
                                              : goal.target_date
                                                ? `Due ${goal.target_date}`
                                                : '';
                                        return (
                                            <WidgetRow
                                                key={goal.id}
                                                label={goal.title || goal.name}
                                                meta={timing}
                                                value={`${progress}%`}
                                                sub={remaining != null ? `${format(remaining)} left` : '—'}
                                                valueTone={overdue ? 'text-rose-700' : 'text-emerald-800'}
                                                bar={{ pct: progress, colorClass: overdue ? 'bg-rose-600' : 'bg-emerald-600' }}
                                                barLabel={`${goal.title || goal.name} progress`}
                                            />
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

export default memo(WealthTargetsWidget);
