import AppLayout from '@/Layouts/AppLayout';
import { Head, Link } from '@inertiajs/react';
import { Plus, Wallet, Banknote, CreditCard, Smartphone, Search, Filter, ArrowUpRight } from 'lucide-react';

interface Props {
    accounts: any[];
    summary: any[];
    netWorth: number;
}

export default function Index({ accounts, summary, netWorth }: Props) {
    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(value);
    };

    const getAccountIcon = (type: string) => {
        switch (type) {
            case 'bank': return <Banknote className="h-5 w-5 text-indigo-600" />;
            case 'wallet': return <Smartphone className="h-5 w-5 text-blue-600" />;
            case 'credit_card': return <CreditCard className="h-5 w-5 text-purple-600" />;
            default: return <Wallet className="h-5 w-5 text-emerald-600" />;
        }
    };

    return (
        <AppLayout header="Accounts Portfolio">
            <Head title="Accounts Portfolio" />

            <div className="space-y-8">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Your Accounts</h2>
                        <p className="text-xs text-slate-500 mt-0.5">Manage bank accounts, digital wallets, cash, and credit cards</p>
                    </div>
                    <Link
                        href={route('accounts.create')}
                        className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs self-start sm:self-auto"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Add New Account</span>
                    </Link>
                </div>

                {/* Account Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    {summary.map((item) => (
                        <div key={item.type} className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex items-center justify-between">
                            <div>
                                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{item.type}s Total</p>
                                <h3 className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums font-sans">{formatCurrency(item.total_balance)}</h3>
                                <p className="text-xs text-slate-500 mt-1">{item.count} Active {item.count === 1 ? 'Account' : 'Accounts'}</p>
                            </div>
                            <div className="h-12 w-12 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                                {getAccountIcon(item.type)}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Toolbar Search & Filter */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search accounts by name or provider..."
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-xs focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                        />
                    </div>
                </div>

                {/* Accounts Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {accounts.map((account) => (
                        <Link
                            key={account.id}
                            href={route('accounts.show', account.id)}
                            className="group bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all duration-200 flex flex-col justify-between"
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-3.5">
                                    <div
                                        className="h-12 w-12 rounded-2xl flex items-center justify-center text-2xl shadow-2xs border border-slate-100"
                                        style={{ backgroundColor: `${account.color || '#f1f5f9'}15` }}
                                    >
                                        {account.icon || (account.type === 'bank' ? '🏦' : '📱')}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors text-sm">
                                            {account.name}
                                        </h4>
                                        <p className="text-xs text-slate-500 capitalize">{account.provider || account.type}</p>
                                    </div>
                                </div>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${account.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                    {account.is_active ? 'Active' : 'Inactive'}
                                </span>
                            </div>

                            <div className="my-6">
                                <p className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">Balance</p>
                                <h3 className="text-2xl font-bold text-slate-900 mt-0.5 tabular-nums font-sans">{formatCurrency(account.balance)}</h3>
                            </div>

                            <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                                <span className="text-slate-400 font-medium">{account.currency || 'BDT'}</span>
                                <span className="font-bold text-indigo-600 group-hover:underline inline-flex items-center gap-0.5">
                                    <span>Details</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
