import AppLayout from '@/Layouts/AppLayout';
import { Head, Link } from '@inertiajs/react';
import {
    ArrowLeft,
    Edit,
    Banknote,
    Smartphone,
    CreditCard,
    Wallet,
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
import { formatDisplayDate } from '@/lib/formatters';
import { useCurrency } from '@/hooks/useCurrency';

interface Transaction {
    id: string;
    type: 'credit' | 'debit' | 'transfer';
    amount: number;
    description: string | null;
    transaction_date: string;
    payee: string | null;
    account_id?: string;
    to_account_id?: string | null;
    is_incoming?: boolean;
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
    transactions?: Transaction[];
}

interface Props {
    account: Account;
    transactions?: { data: Transaction[] } | Transaction[];
}

export default function Show({ account, transactions }: Props) {
    const { currency, format, formatCompact } = useCurrency();
    const recentTransactions: Transaction[] = Array.isArray(transactions)
        ? transactions
        : (transactions?.data ?? account.transactions ?? []);


    const getAccountIcon = (type: string) => {
        switch (type) {
            case 'bank': return <Banknote className="h-6 w-6 text-slate-900" />;
            case 'wallet': return <Smartphone className="h-6 w-6 text-slate-900" />;
            case 'credit_card': return <CreditCard className="h-6 w-6 text-slate-900" />;
            default: return <Wallet className="h-6 w-6 text-slate-900" />;
        }
    };

    const sortedTx = [...recentTransactions].sort((a, b) => 
        new Date(a.transaction_date).getTime() - new Date(b.transaction_date).getTime()
    );

    const isIncomingTx = (tx: Transaction) =>
        tx.type === 'credit' ||
        (tx.type === 'transfer' && (tx.is_incoming === true || tx.to_account_id === account.id));

    // Compute balance progression from real transaction history
    let runningBalance = Number(account.balance);
    sortedTx.forEach((tx) => {
        const amt = Number(tx.amount);
        if (isIncomingTx(tx)) runningBalance -= amt;
        else runningBalance += amt;
    });

    const chartData = sortedTx.map((tx) => {
        const amt = Number(tx.amount);
        if (isIncomingTx(tx)) runningBalance += amt;
        else runningBalance -= amt;
        return {
            name: formatDisplayDate(tx.transaction_date),
            balance: runningBalance,
        };
    });

    if (chartData.length === 0) {
        chartData.push({ name: 'Current', balance: Number(account.balance) });
    }

    return (
        <AppLayout header="Account Details">
            <Head title={`${account.name} - Account Details`} />

            <div className="space-y-8">
                {/* Back Link & Actions Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs pb-4 border-b border-slate-200">
                    <Link
                        href={route('accounts.index')}
                        className="inline-flex items-center gap-2 font-bold text-slate-500 hover:text-slate-900 uppercase transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back to Accounts Portfolio</span>
                    </Link>
                    <div className="flex items-center gap-3">
                        <Link
                            href={route('accounts.index')}
                            className="px-4 py-2 bg-slate-900 text-white font-bold uppercase transition-colors inline-flex items-center gap-2"
                        >
                            <Edit className="h-4 w-4" />
                            <span>Manage Accounts</span>
                        </Link>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column: Account Info & Balance Chart */}
                    <div className="lg:col-span-2 space-y-8">
                        <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-6 sm:p-8 space-y-8">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-slate-200">
                                <div className="flex items-center gap-4">
                                    <div className="h-16 w-16 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0">
                                        {getAccountIcon(account.type)}
                                    </div>
                                    <div>
                                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                            {account.provider || account.type}
                                        </span>
                                        <h1 className="font-serif text-3xl font-bold text-slate-900">{account.name}</h1>
                                    </div>
                                </div>
                                <div className="text-left sm:text-right font-mono">
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Available Balance</p>
                                    <h2 className="text-3xl font-bold text-slate-900 mt-1 tabular-nums">{format(account.balance, account.currency)}</h2>
                                </div>
                            </div>

                            <div>
                                <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block mb-4">BALANCE PROGRESSION</span>
                                <div className="h-[260px] w-full pt-2" role="img" aria-label="Account balance progression chart">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={chartData} margin={{ top: 15, right: 25, left: 15, bottom: 20 }}>
                                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 11, fontFamily: 'monospace' }} dy={10} />
                                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#475569', fontSize: 11, fontFamily: 'monospace' }} tickFormatter={(val) => formatCompact(val)} dx={-5} />
                                            <Tooltip formatter={(value: any) => [format(Number(value) || 0, account.currency), 'Balance']} />
                                            <Area type="linear" dataKey="balance" stroke="#0f172a" strokeWidth={2} fill="#0f172a" fillOpacity={0.08} dot={{ r: 4, fill: '#0f172a' }} />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </div>

                        {/* Recent Account Activity */}
                        <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-6 sm:p-8 space-y-6">
                            <div className="pb-4 border-b border-slate-200">
                                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Activity</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">Recent Activity</h3>
                            </div>

                            <div className="divide-y divide-slate-200">
                                {recentTransactions && recentTransactions.length > 0 ? (
                                    recentTransactions.map((tx) => {
                                        const isIncoming = isIncomingTx(tx);
                                        return (
                                            <div key={tx.id} className="py-4 flex items-center justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0">
                                                        {isIncoming ? <ArrowDownLeft className="h-4 w-4 text-emerald-800" /> :
                                                         tx.type === 'transfer' ? <RefreshCw className="h-4 w-4 text-slate-900" /> : <ArrowUpRight className="h-4 w-4 text-slate-900" />}
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-bold text-slate-900">{tx.description || tx.payee || 'Transaction'}</p>
                                                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">{formatDisplayDate(tx.transaction_date)}</p>
                                                    </div>
                                                </div>
                                                <span className={`text-xs font-mono font-bold tabular-nums ${isIncoming ? 'text-emerald-800' : 'text-slate-900'}`}>
                                                    {isIncoming ? '+' : '-'}{format(tx.amount, account.currency)}
                                                </span>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <p className="text-xs font-mono text-slate-500 py-6 text-center">No recent transactions recorded for this account.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Account Details Panel */}
                    <div className="space-y-6">
                        <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-6 sm:p-8 space-y-6">
                            <div className="pb-4 border-b border-slate-200">
                                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Details</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">Account Parameters</h3>
                            </div>

                            <div className="space-y-3 font-mono text-xs">
                                <div className="flex justify-between py-2 border-b border-slate-200">
                                    <span className="text-slate-500">ACCOUNT TYPE</span>
                                    <span className="font-bold text-slate-900 uppercase">{account.type}</span>
                                </div>
                                <div className="flex justify-between py-2 border-b border-slate-200">
                                    <span className="text-slate-500">PROVIDER</span>
                                    <span className="font-bold text-slate-900">{account.provider || 'SELF-MANAGED'}</span>
                                </div>
                                <div className="flex justify-between py-2 border-b border-slate-200">
                                    <span className="text-slate-500">CURRENCY</span>
                                    <span className="font-bold text-slate-900">{account.currency || currency || 'BDT'}</span>
                                </div>
                                <div className="flex justify-between py-2">
                                    <span className="text-slate-500">STATUS</span>
                                    <span className={`font-bold px-2 py-0.5 border ${account.is_active ? 'border-emerald-800 bg-emerald-50 text-emerald-900' : 'border-slate-300 bg-slate-100 text-slate-500'}`}>
                                        {account.is_active ? 'ACTIVE' : 'INACTIVE'}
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
