import { Link } from '@inertiajs/react';
import { Target, ArrowRight, CheckCircle2 } from 'lucide-react';

interface Props {
    goalsSummary: {
        overall_progress: number;
        active: number;
        completed?: number;
        total_target?: number;
        total_saved?: number;
    };
}

export default function SavingsGoalsWidget({ goalsSummary }: Props) {
    const progress = Math.min(100, Math.round(goalsSummary?.overall_progress || 0));

    return (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                        <Target className="h-4 w-4" />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-slate-900 tracking-tight">Savings Goals</h3>
                        <p className="text-xs text-slate-500">{goalsSummary?.active || 0} active financial goals</p>
                    </div>
                </div>
                <Link
                    href={route('goals.index')}
                    className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                >
                    <ArrowRight className="h-4 w-4" />
                </Link>
            </div>

            {/* Main Overall Progress Ring / Bar */}
            <div className="space-y-3 p-4 rounded-2xl bg-gradient-to-br from-indigo-900 to-slate-900 text-white">
                <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-indigo-200">Target Progress</span>
                    <span className="font-bold tabular-nums font-sans text-emerald-400">{progress}%</span>
                </div>

                <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
                    <div
                        className="bg-gradient-to-r from-indigo-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                        style={{ width: `${progress}%` }}
                    />
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                    <span>{goalsSummary?.active || 0} Active</span>
                    <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                        <CheckCircle2 className="h-3 w-3" /> On Track
                    </span>
                </div>
            </div>

            <div className="mt-4 text-center">
                <Link
                    href={route('goals.index')}
                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:underline"
                >
                    Explore All Goals & Track Progress &rarr;
                </Link>
            </div>
        </div>
    );
}
