import { useState } from 'react';
import { Link } from '@inertiajs/react';
import { Search, Plus, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { QuickActionType } from '@/Components/QuickActionModal';
import { WidgetEmpty } from '@/Components/Dashboard/WidgetParts';
import { formatCurrency, formatDisplayDate } from '@/lib/formatters';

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
    onQuickAction?: (type: QuickActionType) => void;
}

export default function TransactionLedgerWidget({ recentTransactions, onQuickAction }: Props) {
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState<'all' | 'credit' | 'debit'>('all');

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
        <div className="border-2 border-slate-900 bg-white p-6 space-y-4 h-full flex flex-col justify-between">
            {/* Header controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">AUDITED ACTIVITY</span>
                    <h3 className="font-serif text-xl font-bold text-slate-900">Recent Transaction Ledger</h3>
                </div>

                <div className="flex items-center gap-2">
                    {onQuickAction ? (
                        <button
                            onClick={() => onQuickAction('expense')}
                            aria-label="Record new transaction"
                            className="px-3 py-1.5 bg-slate-900 text-white text-xs font-mono font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add Txn</span>
                        </button>
                    ) : (
                        <Link
                            href={route('transactions.index')}
                            className="px-3 py-1.5 bg-slate-900 text-white text-xs font-mono font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add Txn</span>
                        </Link>
                    )}
                    <Link
                        href={route('transactions.index')}
                        className="px-3 py-1.5 border border-slate-300 text-slate-900 text-xs font-mono font-bold uppercase hover:border-slate-900 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs"
                    >
                        View All
                    </Link>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                {/* Type Filter Buttons */}
                <div className="flex items-center border border-slate-900 text-xs font-mono w-full sm:w-auto">
                    <button
                        type="button"
                        onClick={() => setFilterType('all')}
                        aria-pressed={filterType === 'all'}
                        className={`px-3 py-1.5 font-bold uppercase transition-colors cursor-pointer ${
                            filterType === 'all'
                                ? 'bg-slate-900 text-white'
                                : 'bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                        All
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterType('credit')}
                        aria-pressed={filterType === 'credit'}
                        className={`px-3 py-1.5 font-bold uppercase transition-colors cursor-pointer flex items-center gap-1 ${
                            filterType === 'credit'
                                ? 'bg-slate-900 text-white'
                                : 'bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                    >
                        <ArrowDownLeft className="h-3.5 w-3.5" />
                        <span>Income</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterType('debit')}
                        aria-pressed={filterType === 'debit'}
                        className={`px-3 py-1.5 font-bold uppercase transition-colors cursor-pointer flex items-center gap-1 ${
                            filterType === 'debit'
                                ? 'bg-slate-900 text-white'
                                : 'bg-white text-slate-700 hover:bg-slate-50'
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
                        aria-label="Filter transactions"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full pl-8 pr-3 py-1.5 border border-slate-300 bg-background text-xs font-sans text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
                    />
                </div>
            </div>

            {/* Transactions Table */}
            <div className="border border-slate-200 divide-y divide-slate-100 flex-1 min-h-[220px] max-h-[280px] overflow-y-auto">
                {filteredTransactions.length === 0 ? (
                    <div className="p-8">
                        <WidgetEmpty
                            message={search || filterType !== 'all' ? 'No transactions match your filters.' : 'No transactions recorded yet.'}
                            actionLabel="Record Transaction"
                            actionHref={route('transactions.index')}
                        />
                    </div>
                ) : (
                    filteredTransactions.map((tx) => {
                        const isIncome = tx.type === 'credit';

                        return (
                            <div
                                key={tx.id}
                                className="px-4 py-3.5 flex items-center justify-between hover:bg-background transition-colors"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center shrink-0">
                                        {isIncome ? (
                                            <ArrowDownLeft className="h-4 w-4 text-emerald-800" />
                                        ) : (
                                            <ArrowUpRight className="h-4 w-4 text-slate-900" />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-900 truncate">
                                            {tx.description || tx.payee || 'Transaction'}
                                        </p>
                                        <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 mt-0.5">
                                            <span>{tx.account?.name}</span>
                                            <span>•</span>
                                            <span>{tx.category?.name || 'General'}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="text-right shrink-0 ml-4">
                                    <p className={`text-xs font-mono font-bold tabular-nums ${
                                        isIncome ? 'text-emerald-800' : 'text-slate-900'
                                    }`}>
                                        {isIncome ? '+' : '-'}{formatCurrency(tx.amount)}
                                    </p>
                                    <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                                        {formatDisplayDate(tx.transaction_date)}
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
