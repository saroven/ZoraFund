import AppLayout from '@/Layouts/AppLayout';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Edit,
    Trash2,
    Banknote,
    Smartphone,
    CreditCard,
    Wallet,
    Plus,
    ArrowUpRight,
    ArrowDownLeft,
    RefreshCw
} from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer
} from 'recharts';

interface Transaction {
    id: string;
    type: 'credit' | 'debit' | 'transfer';
    amount: number;
    description: string | null;
    transaction_date: string;
    payee: string | null;
    category?: {
        name: string;
        color: string;
    };
    to_account?: {
        name: string;
    };
}

interface Account {
    id: string;
    name: string;
    provider: string | null;
    type: 'bank' | 'wallet' | 'cash' | 'credit_card';
    balance: number;
    currency: string;
    color: string | null;
    icon: string | null;
    is_active: boolean;
    transactions: Transaction[];
}

interface Props {
    account: Account;
}

export default function Show({ account }: Props) {
    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(value);
    };

    const getAccountIcon = (type: string) => {
        switch (type) {
            case 'bank': return <Banknote className="h-6 w-6 text-indigo-600" />;
            case 'wallet': return <Smartphone className="h-6 w-6 text-blue-600" />;
            case 'credit_card': return <CreditCard className="h-6 w-6 text-purple-600" />;
            default: return <Wallet className="h-6 w-6 text-emerald-600" />;
        }
    };

    const chartData = [
        { name: 'Jan', balance: account.balance * 0.8 },
        { name: 'Feb', balance: account.balance * 0.85 },
        { name: 'Mar', balance: account.balance * 0.9 },
        { name: 'Apr', balance: account.balance * 0.95 },
        { name: 'May', balance: account.balance },
    ];

    return (
        <AppLayout header={account.name}>
            <Head title={`${account.name} - Account Details`} />

            <div className="space-y-8">
                {/* Back Link & Actions Header */}
                <div className="flex items-center justify-between">
                    <Link
                        href={route('accounts.index')}
                        className="inline-flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-slate-900 transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back to Accounts</span>
                    </Link>
                    <div className="flex items-center gap-3">
                        <Link
                            href={route('accounts.edit', account.id)}
                            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors inline-flex items-center gap-2 shadow-xs"
                        >
                            <Edit className="h-4 w-4 text-slate-400" />
                            <span>Edit Account</span>
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column: Account Info & Balance Chart */}
                    <div className="lg:col-span-2 space-y-8">
                        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-8">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
                                <div className="flex items-center gap-4">
                                    <div
                                        className="h-16 w-16 rounded-2xl flex items-center justify-center shadow-xs border border-slate-100 bg-slate-50"
                                    >
                                        {getAccountIcon(account.type)}
                                    </div>
                                    <div>
                                        <h1 className="text-2xl font-black text-slate-900 tracking-tight">{account.name}</h1>
                                        <p className="text-xs text-slate-500 font-medium flex items-center gap-2 mt-1">
                                            <span className="capitalize">{account.provider || account.type}</span>
                                            <span className="h-1 w-1 rounded-full bg-slate-300" />
                                            <span className="uppercase text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{account.currency || 'BDT'}</span>
                                        </p>
                                    </div>
                                </div>
                                <div>
                                    <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Available Balance</p>
                                    <h2 className="text-3xl font-black text-slate-900 mt-0.5 tabular-nums font-sans">{formatCurrency(account.balance)}</h2>
                                </div>
                            </div>

                            <div className="pt-6 border-t border-slate-100">
                                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Balance Growth History</h3>
                                <div className="h-[260px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={chartData} margin={{ top: 15, right: 25, left: 15, bottom: 20 }}>
                                            <defs>
                                                <linearGradient id="colorAccBalance" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.2} />
                                                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={10} />
                                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(val) => `৳${val/1000}k`} dx={-5} />
                                            <Tooltip formatter={(value: any) => [formatCurrency(Number(value) || 0), 'Balance']} />
                                            <Area type="linear" dataKey="balance" stroke="#4f46e5" strokeWidth={2} fill="url(#colorAccBalance)" dot={{ r: 4, fill: '#4f46e5' }} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>

                        {/* Recent Account Activity */}
                        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                            <h3 className="text-base font-bold text-slate-900 tracking-tight">Recent Activity</h3>

                            <div className="divide-y divide-slate-100">
                                {account.transactions && account.transactions.length > 0 ? (
                                    account.transactions.map((tx) => (
                                        <div key={tx.id} className="py-3.5 flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
                                                    tx.type === 'credit' ? 'bg-emerald-50 text-emerald-600' :
                                                    tx.type === 'transfer' ? 'bg-indigo-50 text-indigo-600' : 'bg-rose-50 text-rose-600'
                                                }`}>
                                                    {tx.type === 'credit' ? <ArrowDownLeft className="h-4 w-4" /> :
                                                     tx.type === 'transfer' ? <RefreshCw className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-slate-900 line-clamp-1">{tx.description || tx.payee || 'Transaction'}</p>
                                                    <p className="text-[10px] text-slate-400 mt-0.5">{new Date(tx.transaction_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</p>
                                                </div>
                                            </div>
                                            <span className={`text-xs font-bold tabular-nums font-sans ${tx.type === 'credit' ? 'text-emerald-600' : 'text-slate-900'}`}>
                                                {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                                            </span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-slate-400 py-6 text-center">No recent transactions recorded for this account.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Account Details Panel */}
                    <div className="space-y-6">
                        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                            <h3 className="text-base font-bold text-slate-900 tracking-tight">Account Parameters</h3>

                            <div className="space-y-3 text-xs">
                                <div className="flex justify-between py-2 border-b border-slate-100">
                                    <span className="text-slate-500 font-medium">Account Type</span>
                                    <span className="font-bold text-slate-900 capitalize">{account.type}</span>
                                </div>
                                <div className="flex justify-between py-2 border-b border-slate-100">
                                    <span className="text-slate-500 font-medium">Financial Provider</span>
                                    <span className="font-bold text-slate-900">{account.provider || 'Self-Managed'}</span>
                                </div>
                                <div className="flex justify-between py-2 border-b border-slate-100">
                                    <span className="text-slate-500 font-medium">Currency</span>
                                    <span className="font-bold text-slate-900">{account.currency || 'BDT'}</span>
                                </div>
                                <div className="flex justify-between py-2">
                                    <span className="text-slate-500 font-medium">Status</span>
                                    <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${account.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                        {account.is_active ? 'Active' : 'Inactive'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
