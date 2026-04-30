import AppLayout from '@/Layouts/AppLayout';
import { Head, Link } from '@inertiajs/react';
import { 
    ArrowLeft, 
    TrendingUp, 
    TrendingDown, 
    Clock, 
    MoreVertical, 
    Edit, 
    Trash2, 
    Calendar,
    Tag,
    User,
    CreditCard,
    Banknote,
    Smartphone,
    Plus,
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

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    const getAccountIcon = (type: string) => {
        switch (type) {
            case 'bank': return <Banknote className="h-6 w-6" />;
            case 'wallet': return <Smartphone className="h-6 w-6" />;
            case 'credit_card': return <CreditCard className="h-6 w-6" />;
            default: return <Banknote className="h-6 w-6" />;
        }
    };

    // Dummy data for chart since we don't have real history yet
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

            <div className="mb-8 flex items-center justify-between">
                <Link 
                    href={route('accounts.index')}
                    className="flex items-center gap-2 text-slate-500 hover:text-slate-900 transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back to Accounts
                </Link>
                <div className="flex items-center gap-3">
                    <Link
                        href={route('accounts.edit', account.id)}
                        className="btn btn-outline btn-sm gap-2"
                    >
                        <Edit className="h-4 w-4" />
                        Edit Account
                    </Link>
                    <button className="btn btn-primary btn-sm gap-2">
                        <Plus className="h-4 w-4" />
                        New Transaction
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Account Info & Chart */}
                <div className="lg:col-span-2 space-y-8">
                    <div className="card p-8">
                        <div className="flex items-start justify-between">
                            <div className="flex items-center gap-6">
                                <div 
                                    className="h-16 w-16 rounded-2xl flex items-center justify-center text-3xl shadow-sm border border-slate-100"
                                    style={{ backgroundColor: `${account.color || '#f1f5f9'}15`, color: account.color || '#64748b' }}
                                >
                                    {account.icon || (account.type === 'bank' ? '🏦' : '📱')}
                                </div>
                                <div>
                                    <h1 className="text-3xl font-bold text-slate-900">{account.name}</h1>
                                    <p className="text-slate-500 flex items-center gap-2 mt-1">
                                        <span className="capitalize">{account.provider || account.type}</span>
                                        <span className="h-1 w-1 rounded-full bg-slate-300" />
                                        <span className="uppercase text-xs font-bold tracking-wider">{account.currency}</span>
                                    </p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className="text-sm font-medium text-slate-500 uppercase tracking-wider">Available Balance</p>
                                <h2 className="text-4xl font-bold text-slate-900 mt-1">{formatCurrency(account.balance)}</h2>
                            </div>
                        </div>

                        <div className="mt-12 h-[300px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={chartData}>
                                    <defs>
                                        <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={account.color || '#3b82f6'} stopOpacity={0.1}/>
                                            <stop offset="95%" stopColor={account.color || '#3b82f6'} stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                    <XAxis 
                                        dataKey="name" 
                                        axisLine={false} 
                                        tickLine={false} 
                                        tick={{ fill: '#94a3b8', fontSize: 12 }}
                                        dy={10}
                                    />
                                    <YAxis 
                                        axisLine={false} 
                                        tickLine={false} 
                                        tick={{ fill: '#94a3b8', fontSize: 12 }}
                                        tickFormatter={(value) => `৳${value/1000}k`}
                                    />
                                    <Tooltip 
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                        formatter={(value: number) => [formatCurrency(value), 'Balance']}
                                    />
                                    <Area 
                                        type="monotone" 
                                        dataKey="balance" 
                                        stroke={account.color || '#3b82f6'} 
                                        strokeWidth={3}
                                        fillOpacity={1} 
                                        fill="url(#colorBalance)" 
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="card overflow-hidden">
                        <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between">
                            <h3 className="font-bold text-slate-900">Recent Transactions</h3>
                            <Link href={route('transactions.index', { account: account.id })} className="text-xs font-bold text-primary hover:underline">
                                View All
                            </Link>
                        </div>
                        <div className="divide-y divide-slate-50">
                            {account.transactions?.length > 0 ? (
                                account.transactions.slice(0, 10).map((tx) => (
                                    <div key={tx.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                                                tx.type === 'credit' ? 'bg-green-50 text-green-600' : 
                                                tx.type === 'transfer' ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-red-600'
                                            }`}>
                                                {tx.type === 'credit' ? <TrendingUp className="h-5 w-5" /> : 
                                                 tx.type === 'transfer' ? <RefreshCw className="h-5 w-5" /> : <TrendingDown className="h-5 w-5" />}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-900">
                                                    {tx.type === 'transfer' ? (
                                                        `Transfer to ${tx.to_account?.name || 'External'}`
                                                    ) : (
                                                        tx.description || tx.payee || 'Transaction'
                                                    )}
                                                </p>
                                                <div className="flex items-center gap-2 mt-0.5">
                                                    <span className="text-xs text-slate-500">{formatDate(tx.transaction_date)}</span>
                                                    {tx.category && (
                                                        <>
                                                            <span className="h-1 w-1 rounded-full bg-slate-300" />
                                                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{tx.category.name}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className={`text-sm font-bold ${tx.type === 'credit' ? 'text-green-600' : 'text-slate-900'}`}>
                                                {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                                            </p>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                <div className="p-12 text-center text-slate-500">
                                    No transactions found for this account.
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Column: Details & Stats */}
                <div className="space-y-8">
                    <div className="card p-6">
                        <h3 className="font-bold text-slate-900 mb-6">Account Details</h3>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3 text-slate-500">
                                    <Banknote className="h-4 w-4" />
                                    <span className="text-sm">Type</span>
                                </div>
                                <span className="text-sm font-bold text-slate-900 capitalize">{account.type}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3 text-slate-500">
                                    <User className="h-4 w-4" />
                                    <span className="text-sm">Provider</span>
                                </div>
                                <span className="text-sm font-bold text-slate-900">{account.provider || 'N/A'}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3 text-slate-500">
                                    <Calendar className="h-4 w-4" />
                                    <span className="text-sm">Status</span>
                                </div>
                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                                    account.is_active ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                                }`}>
                                    {account.is_active ? 'Active' : 'Inactive'}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="card p-6 bg-slate-900 text-white">
                        <h3 className="font-bold text-white mb-6">Monthly Stats</h3>
                        <div className="space-y-6">
                            <div>
                                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Total Inflow</p>
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xl font-bold text-green-400">+ {formatCurrency(account.transactions?.filter(t => t.type === 'credit').reduce((sum, t) => sum + Number(t.amount), 0) || 0)}</h4>
                                    <TrendingUp className="h-5 w-5 text-green-400 opacity-50" />
                                </div>
                            </div>
                            <div>
                                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider mb-2">Total Outflow</p>
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xl font-bold text-red-400">- {formatCurrency(account.transactions?.filter(t => t.type === 'debit').reduce((sum, t) => sum + Number(t.amount), 0) || 0)}</h4>
                                    <TrendingDown className="h-5 w-5 text-red-400 opacity-50" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
