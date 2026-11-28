import { memo, useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import { Search, Plus, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { QuickActionType } from '@/Components/QuickActionModal';
import { WidgetEmpty, WidgetRow } from '@/Components/Dashboard/WidgetParts';
import { formatDisplayDate } from '@/lib/formatters';
import { useCurrency } from '@/hooks/useCurrency';
import type { LedgerTransaction } from '@/types/dashboard';

interface Props {
    recentTransactions?: LedgerTransaction[];
    onQuickAction?: (type: QuickActionType) => void;
}

function TransactionLedgerWidget({ recentTransactions = [], onQuickAction }: Props) {
    const { format } = useCurrency();
    const [search, setSearch] = useState('');
    const [filterType, setFilterType] = useState<'all' | 'credit' | 'debit'>('all');

    const filteredTransactions = useMemo(() => {
        const query = search.trim().toLowerCase();
        return recentTransactions.filter((tx) => {
            const title = (tx.description || tx.payee || '').toLowerCase();
            const account = (tx.account?.name || '').toLowerCase();
            const category = (tx.category?.name || '').toLowerCase();

            const matchesSearch = !query || title.includes(query) || account.includes(query) || category.includes(query);
            const matchesType = filterType === 'all' ? true : tx.type === filterType;

            return matchesSearch && matchesType;
        });
    }, [recentTransactions, search, filterType]);

    return (
        <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-6 space-y-4 h-full flex flex-col justify-between">
            {/* Header controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Recent Activity</span>
                    <h3 className="font-serif text-xl font-bold text-slate-900">Recent Transactions</h3>
                </div>

                <div className="flex items-center gap-2">
                    {onQuickAction ? (
                        <button
                            onClick={() => onQuickAction('expense')}
                            aria-label="Record new transaction"
                            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add Transaction</span>
                        </button>
                    ) : (
                        <Link
                            href={route('transactions.index')}
                            className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Add Transaction</span>
                        </Link>
                    )}
                    <Link
                        href={route('transactions.index')}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-xs font-semibold hover:border-slate-300 hover:text-slate-900 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                    >
                        View All
                    </Link>
                </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                {/* Type Filter Buttons */}
                <div className="flex items-center p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs w-full sm:w-auto">
                    <button
                        type="button"
                        onClick={() => setFilterType('all')}
                        aria-pressed={filterType === 'all'}
                        className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                            filterType === 'all'
                                ? 'bg-slate-900 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        All
                    </button>
                    <button
                        type="button"
                        onClick={() => setFilterType('credit')}
                        aria-pressed={filterType === 'credit'}
                        className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer flex items-center gap-1 ${
                            filterType === 'credit'
                                ? 'bg-slate-900 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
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
                        className="w-full pl-8 pr-3 py-1.5 border border-slate-300 bg-background text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-900"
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
                            <WidgetRow
                                key={tx.id}
                                icon={isIncome ? ArrowDownLeft : ArrowUpRight}
                                iconTone={isIncome ? 'text-emerald-800' : 'text-slate-900'}
                                label={tx.description || tx.payee || 'Transaction'}
                                meta={`${tx.account?.name || 'Account'} • ${tx.category?.name || 'General'}`}
                                value={`${isIncome ? '+' : '-'}${format(tx.amount)}`}
                                sub={formatDisplayDate(tx.transaction_date)}
                                valueTone={isIncome ? 'text-emerald-800' : 'text-slate-900'}
                            />
                        );
                    })
                )}
            </div>
        </div>
    );
}

export default memo(TransactionLedgerWidget);
