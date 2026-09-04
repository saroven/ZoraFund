import { Link } from '@inertiajs/react';
import { Plus, Shield, Umbrella, Home } from 'lucide-react';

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

    const plans = [
        {
            id: 1,
            name: 'Emergency Reserve Fund',
            saved: 500000,
            target: 1000000,
            percent: 50,
            icon: Shield,
        },
        {
            id: 2,
            name: 'Vacation & Travel',
            saved: 300000,
            target: 500000,
            percent: 60,
            icon: Umbrella,
        },
        {
            id: 3,
            name: 'Property Down Payment',
            saved: 1200000,
            target: 3000000,
            percent: 40,
            icon: Home,
        },
    ];

    return (
        <div className="border-2 border-slate-900 bg-white p-6 space-y-4 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div>
                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">TARGET ACCUMULATION</span>
                    <h3 className="font-serif text-xl font-bold text-slate-900">Savings & Wealth Plans</h3>
                </div>
                <Link
                    href={route('goals.index')}
                    className="px-3 py-1.5 bg-slate-900 text-white text-xs font-mono font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors flex items-center gap-1 cursor-pointer"
                >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Plan</span>
                </Link>
            </div>

            <div className="space-y-4 pt-1">
                {plans.map((plan) => {
                    const Icon = plan.icon;
                    return (
                        <div key={plan.id} className="p-4 border border-slate-200 bg-background space-y-2.5">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <div className="h-7 w-7 border border-slate-300 bg-white flex items-center justify-center">
                                        <Icon className="h-3.5 w-3.5 text-slate-900" />
                                    </div>
                                    <span className="text-xs font-semibold text-slate-900">{plan.name}</span>
                                </div>
                                <span className="text-xs font-mono font-bold text-slate-900 border border-slate-300 px-2 py-0.5 bg-white">
                                    {plan.percent}%
                                </span>
                            </div>

                            <div className="w-full bg-slate-200 h-2 border border-slate-300">
                                <div
                                    className="bg-slate-900 h-full transition-all duration-500"
                                    style={{ width: `${plan.percent}%` }}
                                />
                            </div>

                            <div className="flex items-center justify-between text-xs font-mono text-slate-500">
                                <span className="text-slate-900 font-bold tabular-nums">{formatCurrency(plan.saved)}</span>
                                <span>TARGET: <strong className="text-slate-900 tabular-nums">{formatCurrency(plan.target)}</strong></span>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs font-mono">
                <span className="text-slate-500 uppercase">CUMULATIVE TARGET SAVINGS</span>
                <span className="font-bold text-emerald-800 tabular-nums">{formatCurrency(overallSaved)}</span>
            </div>
        </div>
    );
}
