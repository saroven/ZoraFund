import { useState, useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import { Search, X, Loader2, CreditCard, Landmark, Target, ArrowUpRight, ArrowDownLeft, ArrowRight } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';

interface SearchResult {
    accounts: Array<{
        id: string;
        name: string;
        provider?: string;
        type: string;
        balance: number;
    }>;
    debts: Array<{
        id: string;
        name: string;
        lender_name?: string;
        type: string;
        current_balance: number;
        status: string;
    }>;
    goals: Array<{
        id: string;
        name: string;
        current_amount: number;
        target_amount: number;
        status: string;
    }>;
    transactions: Array<{
        id: string;
        description: string;
        payee?: string;
        amount: number;
        type: string;
        transaction_date: string;
        account?: { name: string };
        category?: { name: string };
    }>;
}

export default function QuickSearch() {
    // Header search is independent of page filters (?search= belongs to the
    // page's own toolbar). Never hydrate from URL, and always clear after
    // navigation so the dropdown doesn't reopen on page load.
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult>({
        accounts: [],
        debts: [],
        goals: [],
        transactions: [],
    });
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Debounced search query with request cancellation (avoids out-of-order results)
    useEffect(() => {
        const trimmed = query.trim();
        if (!trimmed) {
            setResults({ accounts: [], debts: [], goals: [], transactions: [] });
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const base = typeof route === 'function' ? route('quick-search') : '/quick-search';
                const res = await fetch(`${base}?q=${encodeURIComponent(trimmed)}`, {
                    headers: {
                        Accept: 'application/json',
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                    signal: controller.signal,
                });
                if (res.ok) {
                    const data = await res.json();
                    setResults(data);
                    // Don't auto-open here: open is driven by typing/focus only,
                    // otherwise the dropdown pops open on page load.
                }
            } catch (err: any) {
                // Ignore aborts; silent on network cancel
                if (err?.name !== 'AbortError') {
                    // no-op
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        }, 180);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    // Close when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        };

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = query.trim();
        if (trimmed) {
            const search = trimmed;
            setQuery('');
            setResults({ accounts: [], debts: [], goals: [], transactions: [] });
            setIsOpen(false);
            router.get(route('transactions.index'), { search });
        }
    };

    const handleSelect = (url: string) => {
        setQuery('');
        setResults({ accounts: [], debts: [], goals: [], transactions: [] });
        setIsOpen(false);
        router.visit(url);
    };

    const hasResults =
        results.debts.length > 0 ||
        results.accounts.length > 0 ||
        results.transactions.length > 0 ||
        results.goals.length > 0;

    return (
        <div ref={containerRef} className="relative block">
            <form onSubmit={handleSubmit} className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <input
                    type="text"
                    placeholder="Search records, accounts, debts..."
                    aria-label="Search records, accounts, debts..."
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        if (e.target.value.trim()) {
                            setIsOpen(true);
                        }
                    }}
                    onFocus={() => {
                        if (query.trim() && hasResults) {
                            setIsOpen(true);
                        }
                    }}
                    className="h-9 w-40 sm:w-60 lg:w-72 border border-slate-200 bg-background pl-9 pr-8 text-xs font-mono focus:bg-white focus:border-slate-900 transition-colors placeholder:text-slate-400 placeholder:font-sans outline-none"
                />
                {isLoading ? (
                    <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 animate-spin pointer-events-none" />
                ) : query ? (
                    <button
                        type="button"
                        onClick={() => {
                            setQuery('');
                            setIsOpen(false);
                        }}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
                    >
                        <X className="h-3 w-3" />
                    </button>
                ) : null}
            </form>

            {/* Quick Search Dropdown Results */}
            {isOpen && query.trim() && (
                <div className="absolute top-full right-0 sm:left-0 sm:right-auto mt-1.5 w-80 sm:w-96 max-h-[75vh] overflow-y-auto bg-white border-2 border-slate-900 shadow-2xl z-50 font-sans divide-y divide-slate-100">
                    {isLoading && !hasResults ? (
                        <div className="p-4 text-center font-mono text-xs text-slate-500 flex items-center justify-center gap-2">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Searching records...</span>
                        </div>
                    ) : !hasResults ? (
                        <div className="p-5 text-center font-mono text-xs text-slate-500 space-y-1">
                            <p className="font-bold text-slate-700">No results found</p>
                            <p className="text-[11px] text-slate-400 font-sans">
                                No records matching "{query.trim()}"
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Debts / Liabilities */}
                            {results.debts.length > 0 && (
                                <div className="p-2.5">
                                    <span className="px-2 py-1 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                        <CreditCard className="h-3 w-3" /> Liabilities ({results.debts.length})
                                    </span>
                                    <div className="mt-1 space-y-0.5">
                                        {results.debts.map((debt) => (
                                            <button
                                                key={debt.id}
                                                type="button"
                                                onClick={() => handleSelect(route('debts.index', { search: debt.name }))}
                                                className="w-full text-left px-2 py-1.5 hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer group"
                                            >
                                                <div className="min-w-0 pr-2">
                                                    <p className="text-xs font-bold text-slate-900 group-hover:text-blue-700 truncate">
                                                        {debt.name}
                                                    </p>
                                                    <p className="text-[10px] text-slate-500 font-mono truncate">
                                                        {debt.lender_name || 'Individual / Institution'}
                                                    </p>
                                                </div>
                                                <div className="text-right shrink-0">
                                                    <span className="text-xs font-mono font-bold text-rose-700 block">
                                                        {formatCurrency(debt.current_balance)}
                                                    </span>
                                                    <span className="text-[9px] uppercase font-mono text-slate-400">
                                                        {debt.status}
                                                    </span>
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Accounts */}
                            {results.accounts.length > 0 && (
                                <div className="p-2.5">
                                    <span className="px-2 py-1 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                        <Landmark className="h-3 w-3" /> Accounts ({results.accounts.length})
                                    </span>
                                    <div className="mt-1 space-y-0.5">
                                        {results.accounts.map((acc) => (
                                            <button
                                                key={acc.id}
                                                type="button"
                                                onClick={() => handleSelect(route('accounts.index', { search: acc.name }))}
                                                className="w-full text-left px-2 py-1.5 hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer group"
                                            >
                                                <div className="min-w-0 pr-2">
                                                    <p className="text-xs font-bold text-slate-900 group-hover:text-blue-700 truncate">
                                                        {acc.name}
                                                    </p>
                                                    <p className="text-[10px] text-slate-500 font-mono truncate">
                                                        {acc.provider || acc.type}
                                                    </p>
                                                </div>
                                                <span className="text-xs font-mono font-bold text-slate-900 shrink-0">
                                                    {formatCurrency(acc.balance)}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Goals */}
                            {results.goals.length > 0 && (
                                <div className="p-2.5">
                                    <span className="px-2 py-1 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                        <Target className="h-3 w-3" /> Goals ({results.goals.length})
                                    </span>
                                    <div className="mt-1 space-y-0.5">
                                        {results.goals.map((goal) => (
                                            <button
                                                key={goal.id}
                                                type="button"
                                                onClick={() => handleSelect(route('goals.index', { search: goal.name }))}
                                                className="w-full text-left px-2 py-1.5 hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer group"
                                            >
                                                <p className="text-xs font-bold text-slate-900 group-hover:text-blue-700 truncate">
                                                    {goal.name}
                                                </p>
                                                <span className="text-xs font-mono font-bold text-slate-700 shrink-0">
                                                    {formatCurrency(goal.current_amount)} / {formatCurrency(goal.target_amount)}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Transactions */}
                            {results.transactions.length > 0 && (
                                <div className="p-2.5">
                                    <span className="px-2 py-1 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                        <ArrowRight className="h-3 w-3" /> Transactions ({results.transactions.length})
                                    </span>
                                    <div className="mt-1 space-y-0.5">
                                        {results.transactions.map((tx) => {
                                            const isIncome = tx.type === 'credit' || tx.type === 'income';
                                            return (
                                                <button
                                                    key={tx.id}
                                                    type="button"
                                                    onClick={() => handleSelect(route('transactions.index', { search: tx.description || tx.payee || query }))}
                                                    className="w-full text-left px-2 py-1.5 hover:bg-slate-50 flex items-center justify-between transition-colors cursor-pointer group"
                                                >
                                                    <div className="min-w-0 pr-2">
                                                        <p className="text-xs font-bold text-slate-900 group-hover:text-blue-700 truncate">
                                                            {tx.description || tx.payee || 'Transaction'}
                                                        </p>
                                                        <p className="text-[10px] text-slate-500 font-mono">
                                                            {tx.transaction_date} {tx.account?.name ? `• ${tx.account.name}` : ''}
                                                        </p>
                                                    </div>
                                                    <span className={`text-xs font-mono font-bold tabular-nums shrink-0 ${isIncome ? 'text-emerald-700' : 'text-slate-900'}`}>
                                                        {isIncome ? '+' : '-'}{formatCurrency(tx.amount)}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </>
                    )}

                    {/* Footer: View All in Transactions */}
                    <div className="p-2 bg-slate-50">
                        <button
                            type="button"
                            onClick={() => {
                                const search = query.trim();
                                setQuery('');
                                setResults({ accounts: [], debts: [], goals: [], transactions: [] });
                                setIsOpen(false);
                                router.get(route('transactions.index'), { search });
                            }}
                            className="w-full py-1.5 px-3 text-center text-xs font-mono font-bold text-slate-700 hover:text-slate-900 hover:bg-white border border-slate-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                            <span>View all in Transactions</span>
                            <ArrowRight className="h-3 w-3" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
