import { Link } from '@inertiajs/react';
import { Target, Plus, Shield, Umbrella, Home } from 'lucide-react';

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
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val);
    };

    const overallSaved = goalsSummary?.total_saved || 84554;

    // Sample plans corresponding to reference design concept
    const plans = [
        {
            id: 1,
            name: 'Emergency Fund',
            saved: 5000,
            target: 10000,
            percent: 50,
            icon: Shield,
            color: 'bg-amber-100 text-amber-600',
        },
        {
            id: 2,
            name: 'Vacation Fund',
            saved: 3000,
            target: 5000,
            percent: 60,
            icon: Umbrella,
            color: 'bg-indigo-100 text-indigo-600',
        },
        {
            id: 3,
            name: 'Home Down Payment',
            saved: 12000,
            target: 30000,
            percent: 40,
            icon: Home,
            color: 'bg-emerald-100 text-emerald-600',
        },
    ];

    return (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
            {/* Header with Total Savings & Add Plan Button */}
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">Saving Plans</h3>
                    <p className="text-xs font-semibold text-slate-500 mt-0.5">
                        Total Savings: <span className="text-indigo-600 font-bold tabular-nums font-sans">{formatCurrency(overallSaved)}</span>
                    </p>
                </div>
                <Link
                    href={route('goals.index')}
                    className="px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors flex items-center gap-1 cursor-pointer"
                >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Plan</span>
                </Link>
            </div>

            {/* Saving Plans List */}
            <div className="space-y-4 my-2">
                {plans.map((plan) => {
                    const Icon = plan.icon;
                    return (
                        <div key={plan.id} className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-2">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <div className={`h-8 w-8 rounded-xl ${plan.color} flex items-center justify-center`}>
                                        <Icon className="h-4 w-4" />
                                    </div>
                                    <span className="text-xs font-bold text-slate-900">{plan.name}</span>
                                </div>
                                <span className="text-[11px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded-full border border-slate-200/60">
                                    {plan.percent}%
                                </span>
                            </div>

                            <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                                <div
                                    className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                                    style={{ width: `${plan.percent}%` }}
                                />
                            </div>

                            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                                <span className="text-slate-900 font-bold tabular-nums font-sans">{formatCurrency(plan.saved)}</span>
                                <span>Target: <strong className="text-slate-700 tabular-nums font-sans">{formatCurrency(plan.target)}</strong></span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
