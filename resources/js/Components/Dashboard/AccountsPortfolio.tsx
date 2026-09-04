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
                return <Building2 className="h-4 w-4 text-slate-900" />;
            case 'wallet':
                return <Smartphone className="h-4 w-4 text-slate-900" />;
            case 'credit':
                return <CreditCard className="h-4 w-4 text-slate-900" />;
            default:
                return <Banknote className="h-4 w-4 text-emerald-800" />;
        }
    };

    const totalPortfolio = accountsSummary.reduce((acc, curr) => acc + (Number(curr.total_balance) || 0), 0);

    return (
        <div className="border-2 border-slate-900 bg-white p-6 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-slate-200">
                <div>
                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">ASSET BREAKDOWN</span>
                    <h3 className="font-serif text-xl font-bold text-slate-900">Accounts Portfolio</h3>
                </div>
                <Link
                    href={route('accounts.index')}
                    className="text-xs font-mono font-bold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1"
                    title="Manage Accounts"
                >
                    <span>View All</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>

            <div className="space-y-3">
                {accountsSummary.map((acc) => (
                    <div
                        key={acc.type}
                        className="flex items-center justify-between p-3.5 border border-slate-200 bg-background"
                    >
                        <div className="flex items-center gap-3">
                            <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center">
                                {getAccountIcon(acc.type)}
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-slate-900 capitalize">{acc.type} Accounts</p>
                                <p className="text-[10px] font-mono text-slate-500">{acc.count} active {acc.count === 1 ? 'account' : 'accounts'}</p>
                            </div>
                        </div>
                        <div className="text-right">
                            <p className="text-xs font-mono font-bold text-slate-900 tabular-nums">
                                {formatCurrency(acc.total_balance)}
                            </p>
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between text-xs font-mono mb-3">
                    <span className="text-slate-500 uppercase">LIQUID PORTFOLIO TOTAL</span>
                    <span className="font-bold text-slate-900 tabular-nums">{formatCurrency(totalPortfolio)}</span>
                </div>
                <Link
                    href={route('accounts.create')}
                    className="w-full py-2.5 px-3 border border-slate-900 hover:bg-slate-900 hover:text-white text-slate-900 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add New Account</span>
                </Link>
            </div>
        </div>
    );
}
