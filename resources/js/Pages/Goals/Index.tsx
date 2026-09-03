import AppLayout from '@/Layouts/AppLayout';
import { Head } from '@inertiajs/react';
import { Plus, Target, CheckCircle2, Clock, Shield, Umbrella, Home } from 'lucide-react';
import { useState } from 'react';

interface Goal {
    id: string;
    name: string;
    description: string | null;
    target_amount: number;
    current_amount: number;
    currency: string;
    target_date: string | null;
    status: 'active' | 'completed' | 'paused' | 'cancelled';
    priority: 'low' | 'medium' | 'high';
    color: string | null;
    icon: string | null;
    progress_percentage: number;
    remaining_amount: number;
    days_remaining: number | null;
    is_overdue: boolean;
    is_on_track: boolean;
}

interface Summary {
    total: number;
    active: number;
    completed: number;
    total_target: number;
    total_saved: number;
    overall_progress: number;
}

interface Props {
    goals: Goal[];
    summary: Summary;
}

export default function Index({ goals, summary }: Props) {
    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(value);
    };

    return (
        <AppLayout header="Savings & Financial Goals">
            <Head title="Financial Goals" />

            <div className="space-y-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Savings & Target Goals</h2>
                        <p className="text-xs text-slate-500 mt-0.5">Track your progress towards short-term and long-term financial milestones</p>
                    </div>
                    <button
                        className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs self-start sm:self-auto"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Create New Goal</span>
                    </button>
                </div>

                {/* Overall Goals Progress Ring Banner */}
                <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-xl">
                        <div className="flex items-center gap-2">
                            <span className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-300">
                                <Target className="h-4 w-4" />
                            </span>
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Overall Target Progress</span>
                        </div>
                        <h3 className="text-3xl font-extrabold tabular-nums font-sans text-emerald-400">
                            {Math.round(summary?.overall_progress || 0)}% Completed
                        </h3>
                        <p className="text-xs text-slate-300">
                            Saved <strong className="text-white tabular-nums font-sans">{formatCurrency(summary?.total_saved || 0)}</strong> of <strong className="text-white tabular-nums font-sans">{formatCurrency(summary?.total_target || 0)}</strong> total target across {summary?.active || 0} active goals.
                        </p>
                    </div>

                    <div className="flex items-center gap-4 bg-slate-800/80 p-4 rounded-2xl border border-slate-700/60">
                        <div className="text-center px-3">
                            <p className="text-xl font-bold text-white tabular-nums font-sans">{summary?.active || 0}</p>
                            <p className="text-[10px] text-slate-400 uppercase font-semibold">Active</p>
                        </div>
                        <div className="h-8 w-px bg-slate-700" />
                        <div className="text-center px-3">
                            <p className="text-xl font-bold text-emerald-400 tabular-nums font-sans">{summary?.completed || 0}</p>
                            <p className="text-[10px] text-slate-400 uppercase font-semibold">Completed</p>
                        </div>
                    </div>
                </div>

                {/* Goals Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {goals.map((goal) => {
                        const progress = Math.min(100, Math.round(goal.progress_percentage || 0));

                        return (
                            <div
                                key={goal.id}
                                className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-300 transition-colors"
                            >
                                <div className="flex items-start justify-between">
                                    <div>
                                        <h4 className="font-bold text-slate-900 text-base">{goal.name}</h4>
                                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{goal.description || 'Target savings milestone'}</p>
                                    </div>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                                        goal.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-indigo-50 text-indigo-700'
                                    }`}>
                                        {goal.status}
                                    </span>
                                </div>

                                <div className="space-y-2">
                                    <div className="flex items-center justify-between text-xs font-semibold">
                                        <span className="text-slate-500">Progress</span>
                                        <span className="text-indigo-600 font-bold tabular-nums font-sans">{progress}%</span>
                                    </div>

                                    <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                        <div
                                            className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>

                                    <div className="flex items-center justify-between text-xs pt-1">
                                        <span className="font-bold text-slate-900 tabular-nums font-sans">{formatCurrency(goal.current_amount)}</span>
                                        <span className="text-slate-500 text-[11px]">Target: <strong className="text-slate-700 tabular-nums font-sans">{formatCurrency(goal.target_amount)}</strong></span>
                                    </div>
                                </div>

                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                                    <span className="flex items-center gap-1">
                                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                                        <span>{goal.days_remaining ? `${goal.days_remaining} days left` : 'No deadline'}</span>
                                    </span>
                                    <span className="font-semibold text-emerald-600 flex items-center gap-1">
                                        <CheckCircle2 className="h-3.5 w-3.5" /> On Track
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </AppLayout>
    );
}
