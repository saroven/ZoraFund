import { Link } from '@inertiajs/react';
import { Plus, ArrowRight, Building2, Smartphone, Banknote, CreditCard } from 'lucide-react';

interface Props {
    accountsSummary: any[];
}

export default function AccountsPortfolio({ accountsSummary }: Props) {
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val);
    };

    const getAccountIcon = (type: string) => {
        switch (type.toLowerCase()) {
            case 'bank':
                return <Building2 className="h-4 w-4 text-indigo-600" />;
            case 'wallet':
                return <Smartphone className="h-4 w-4 text-blue-600" />;
            case 'credit':
                return <CreditCard className="h-4 w-4 text-purple-600" />;
            default:
                return <Banknote className="h-4 w-4 text-emerald-600" />;
        }
    };

    const totalPortfolio = accountsSummary.reduce((acc, curr) => acc + (Number(curr.total_balance) || 0), 0);

    return (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-5">
                <div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">Accounts Portfolio</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{formatCurrency(totalPortfolio)} total liquid assets</p>
                </div>
                <Link
                    href={route('accounts.index')}
                    className="p-2 rounded-xl text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                    title="Manage Accounts"
                >
                    <ArrowRight className="h-4 w-4" />
                </Link>
            </div>

            <div className="space-y-3">
                {accountsSummary.map((acc) => (
                    <div
                        key={acc.type}
                        className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50/70 hover:bg-slate-100/80 border border-slate-100 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-xl bg-white flex items-center justify-center shadow-2xs border border-slate-200/60">
                                {getAccountIcon(acc.type)}
                            </div>
                            <div>
                                <p className="text-xs font-bold text-slate-900 capitalize">{acc.type} Accounts</p>
                                <p className="text-[11px] text-slate-500">{acc.count} active {acc.count === 1 ? 'account' : 'accounts'}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-xs font-bold text-slate-900 tabular-nums font-sans">
                                {formatCurrency(acc.total_balance)}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100">
                <Link
                    href={route('accounts.create')}
                    className="w-full py-2 px-3 rounded-xl border border-dashed border-slate-300 hover:border-indigo-500 hover:bg-indigo-50/50 text-indigo-600 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add New Account</span>
                </Link>
            </div>
        </div>
    );
}
