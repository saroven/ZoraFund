import AppLayout from '@/Layouts/AppLayout';
import { Head, Link } from '@inertiajs/react';
import { Plus, Wallet, Banknote, CreditCard, Smartphone, MoreVertical, Search, Filter } from 'lucide-react';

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
            case 'bank': return <Banknote className="h-5 w-5" />;
            case 'wallet': return <Smartphone className="h-5 w-5" />;
            case 'credit_card': return <CreditCard className="h-5 w-5" />;
            default: return <Wallet className="h-5 w-5" />;
        }
    };

    return (
        <AppLayout header="Accounts">
            <Head title="Accounts" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Your Accounts</h2>
                    <p className="text-slate-500">Manage your banks, wallets and cash</p>
                </div>
                <Link href={route('accounts.create')} className="btn btn-primary gap-2">
                    <Plus className="h-5 w-5" />
                    Add Account
                </Link>
            </div>

            {/* Account Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                {summary.map((item) => (
                    <div key={item.type} className="card p-6 flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">{item.type}s</p>
                            <h3 className="mt-1 text-xl font-bold text-slate-900">{formatCurrency(item.total_balance)}</h3>
                            <p className="text-xs text-slate-400 mt-1">{item.count} Active Accounts</p>
                        </div>
                        <div className="h-12 w-12 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400">
                            {getAccountIcon(item.type)}
                        </div>
                    </div>
                ))}
            </div>

            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div className="relative flex-1 max-w-sm">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search accounts..."
                        className="h-10 w-full rounded-xl border-slate-200 bg-white pl-10 text-sm focus:border-primary focus:ring-primary"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <button className="btn btn-outline gap-2 h-10">
                        <Filter className="h-4 w-4" />
                        Filter
                    </button>
                </div>
            </div>

            {/* Accounts Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {accounts.map((account) => (
                    <Link
                        key={account.id}
                        href={route('accounts.show', account.id)}
                        className="group card p-6 hover:border-primary/50 transition-all duration-300"
                    >
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-4">
                                <div
                                    className="h-12 w-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-slate-100"
                                    style={{ backgroundColor: `${account.color || '#f1f5f9'}15` }}
                                >
                                    {account.icon || (account.type === 'bank' ? '🏦' : '📱')}
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-900 group-hover:text-primary transition-colors">
                                        {account.name}
                                    </h4>
                                    <p className="text-xs text-slate-500 capitalize">{account.provider || account.type}</p>
                                </div>
                            </div>
                            <button className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-50">
                                <MoreVertical className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="mt-8">
                            <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Current Balance</p>
                            <h3 className="text-2xl font-bold text-slate-900 mt-1">{formatCurrency(account.balance)}</h3>
                        </div>

                        <div className="mt-6 pt-6 border-t border-slate-50 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <div className={`h-2 w-2 rounded-full ${account.is_active ? 'bg-secondary' : 'bg-slate-300'}`} />
                                <span className="text-xs font-medium text-slate-500">
                                    {account.is_active ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                            <button className="text-xs font-bold text-primary hover:underline">
                                View Details
                            </button>
                        </div>
                    </Link>
                ))}
            </div>
        </AppLayout>
    );
}
