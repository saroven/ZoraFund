import { Link } from '@inertiajs/react';
import { CreditCard, ArrowRight, ShieldCheck, AlertCircle } from 'lucide-react';

interface Props {
    debtSummary: {
        total_debts: number;
        active_debts: number;
        paid_off_debts: number;
        total_liabilities: number;
        total_paid_principal: number;
        monthly_minimums: number;
        weighted_apr: number;
    };
}

export default function LiabilitiesWidget({ debtSummary }: Props) {
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val || 0);
    };

    const totalLiabilities = debtSummary?.total_liabilities || 0;
    const monthlyMinimums = debtSummary?.monthly_minimums || 0;
    const activeCount = debtSummary?.active_debts || 0;
    const weightedApr = debtSummary?.weighted_apr || 0;

    return (
        <div className="border-2 border-slate-900 bg-white p-6 space-y-4 h-full flex flex-col justify-between font-sans">
            <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">PORTFOLIO OBLIGATIONS</span>
                        <h3 className="font-serif text-xl font-bold text-slate-900">Liabilities & Debts</h3>
                    </div>
                    <Link
                        href={route('debts.index')}
                        className="p-1.5 border border-slate-300 hover:border-slate-900 text-slate-600 hover:text-slate-900 transition-colors"
                        title="Manage Liabilities"
                    >
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>

                <div className="mt-4 space-y-4">
                    <div className="flex items-baseline justify-between">
                        <span className="text-xs font-mono text-slate-500 uppercase">Active Liabilities</span>
                        <span className="font-mono text-2xl font-bold text-rose-800 tabular-nums">
                            {formatCurrency(totalLiabilities)}
                        </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-2">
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
                </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between font-mono text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                    <CreditCard className="h-3.5 w-3.5 text-slate-600" />
                    <span>{activeCount} Active {activeCount === 1 ? 'Liability' : 'Liabilities'}</span>
                </span>
                <Link
                    href={route('debts.index')}
                    className="font-bold text-slate-900 uppercase hover:underline"
                >
                    Pay Down →
                </Link>
            </div>
        </div>
    );
}
