import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Search, ArrowLeftRight, Plus, ArrowUpRight, ArrowDownLeft } from 'lucide-react';

interface TransactionItem {
    id: number | string;
    description?: string;
    payee?: string;
    transaction_date: string;
    type: 'credit' | 'debit' | string;
    amount: number;
    account: {
        name: string;
    };
    category?: {
        name: string;
        color?: string;
    };
}

interface Props {
    recentTransactions: TransactionItem[];
}

export default function TransactionLedgerWidget({ recentTransactions }: Props) {
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState<'all' | 'credit' | 'debit'>('all');

    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val);
    };

    const filteredTransactions = recentTransactions.filter((tx) => {
        const title = (tx.description || tx.payee || '').toLowerCase();
        const account = (tx.account?.name || '').toLowerCase();
        const category = (tx.category?.name || '').toLowerCase();
        const query = search.toLowerCase();

        const matchesSearch = title.includes(query) || account.includes(query) || category.includes(query);
        const matchesType = filterType === 'all' ? true : tx.type === filterType;

        return matchesSearch && matchesType;
    });

    return (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
            {/* Header controls */}
            <div className="p-6 pb-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">Recent Activity Ledger</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Real-time transaction stream across all linked accounts</p>
                </div>

                <div className="flex items-center gap-2">
                    <Link
                        href={route('transactions.create')}
                        className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Add Txn</span>
                    </Link>
                    <Link
                        href={route('transactions.index')}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
                    >
                        View All
                    </Link>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="px-6 py-3 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                {/* Type Filter Buttons */}
                <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200/80 w-full sm:w-auto text-xs">
                    <button
                        onClick={() => setFilterType('all')}
                        className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                            filterType === 'all'
                                ? 'bg-slate-900 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        All
                    </button>
                    <button
                        onClick={() => setFilterType('credit')}
                        className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                            filterType === 'credit'
                                ? 'bg-emerald-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-emerald-600'
                        }`}
                    >
                        <ArrowDownLeft className="h-3.5 w-3.5" />
                        <span>Income</span>
                    </button>
                    <button
                        onClick={() => setFilterType('debit')}
                        className={`px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1 ${
                            filterType === 'debit'
                                ? 'bg-rose-600 text-white shadow-2xs'
                                : 'text-slate-600 hover:text-rose-600'
                        }`}
                    >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        <span>Expenses</span>
                    </button>
                </div>

                {/* Inline Search Input */}
                <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Filter transactions..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                    />
                </div>
            </div>

            {/* Transactions List */}
            <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
                {filteredTransactions.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-xs">
                        No transactions found matching your criteria.
                    </div>
                ) : (
                    filteredTransactions.map((tx) => {
                        const isIncome = tx.type === 'credit';
                        const catColor = tx.category?.color || '#64748b';

                        return (
                            <div
                                key={tx.id}
                                className="px-6 py-3.5 flex items-center justify-between hover:bg-slate-50/80 transition-colors"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                                        isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-600'
                                    }`}>
                                        {isIncome ? (
                                            <ArrowDownLeft className="h-4 w-4" />
                                        ) : (
                                            <ArrowUpRight className="h-4 w-4" />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-900 truncate">
                                            {tx.description || tx.payee || 'Transaction'}
                                        </p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className="text-[11px] text-slate-500 font-medium truncate">
                                                {tx.account?.name}
                                            </span>
                                            <span className="text-slate-300">•</span>
                                            <span
                                                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                                                style={{
                                                    backgroundColor: `${catColor}15`,
                                                    color: catColor,
                                                }}
                                            >
                                                {tx.category?.name || 'General'}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="text-right shrink-0 ml-4">
                                    <p className={`text-xs font-bold font-mono tabular-nums ${
                                        isIncome ? 'text-emerald-600' : 'text-slate-900'
                                    }`}>
                                        {isIncome ? '+' : '-'}{formatCurrency(tx.amount)}
                                    </p>
                                    <p className="text-[10px] text-slate-400 mt-0.5">
                                        {new Date(tx.transaction_date).toLocaleDateString('en-US', {
                                            month: 'short',
                                            day: 'numeric',
                                        })}
                                    </p>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}
