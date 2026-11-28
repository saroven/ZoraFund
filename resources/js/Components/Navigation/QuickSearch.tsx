import { useState, useEffect, useRef, useMemo } from 'react';
import { router } from '@inertiajs/react';
import {
    Search,
    X,
    Loader2,
    CreditCard,
    Landmark,
    Target,
    ArrowRight,
    RefreshCw,
    PieChart,
    LayoutDashboard,
    Wallet,
    BarChart3,
    Sparkles,
    CornerDownLeft,
} from 'lucide-react';
import {
    formatDisplayDate,
    formatDisplayMonth,
} from '@/lib/formatters';
import { useCurrency } from '@/hooks/useCurrency';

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
    recurring: Array<{
        id: string;
        name: string;
        amount: number;
        type: string;
        frequency: string;
        next_due_date?: string;
        status: string;
        account?: { name: string };
        category?: { name: string };
    }>;
    budgets: Array<{
        id: string;
        amount: number;
        month: string;
        notes?: string;
        category?: { name: string };
    }>;
}

export default function QuickSearch() {
    const { format } = useCurrency();
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult>({
        accounts: [],
        debts: [],
        goals: [],
        transactions: [],
        recurring: [],
        budgets: [],
    });
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const desktopInputRef = useRef<HTMLInputElement>(null);
    const mobileInputRef = useRef<HTMLInputElement>(null);

    const clearResults = () => {
        setResults({
            accounts: [],
            debts: [],
            goals: [],
            transactions: [],
            recurring: [],
            budgets: [],
        });
    };

    // Fast-jump navigation items shown on initial focus (when query is empty)
    const quickNavItems = useMemo(
        () => [
            {
                id: 'nav-dashboard',
                name: 'Dashboard',
                description: 'Financial telemetry & overview',
                icon: LayoutDashboard,
                href: typeof route === 'function' ? route('dashboard') : '/dashboard',
            },
            {
                id: 'nav-accounts',
                name: 'Accounts & Wallets',
                description: 'Bank balances, cards & cash',
                icon: Landmark,
                href: typeof route === 'function' ? route('accounts.index') : '/accounts',
            },
            {
                id: 'nav-transactions',
                name: 'Transactions Ledger',
                description: 'Complete income & expense log',
                icon: Wallet,
                href: typeof route === 'function' ? route('transactions.index') : '/transactions',
            },
            {
                id: 'nav-recurring',
                name: 'Recurring Schedules',
                description: 'Subscriptions & automated bills',
                icon: RefreshCw,
                href: typeof route === 'function' ? route('recurring.index') : '/recurring',
            },
            {
                id: 'nav-budgets',
                name: 'Monthly Budgets',
                description: 'Envelope spending limits',
                icon: PieChart,
                href: typeof route === 'function' ? route('budgets.index') : '/budgets',
            },
            {
                id: 'nav-goals',
                name: 'Financial Goals',
                description: 'Savings targets & progress',
                icon: Target,
                href: typeof route === 'function' ? route('goals.index') : '/goals',
            },
            {
                id: 'nav-debts',
                name: 'Liabilities & Debts',
                description: 'Loans, borrowing & payoffs',
                icon: CreditCard,
                href: typeof route === 'function' ? route('debts.index') : '/debts',
            },
            {
                id: 'nav-reports',
                name: 'Reports & Statements',
                description: 'Tax certificates & cashflow',
                icon: BarChart3,
                href: typeof route === 'function' ? route('reports.index') : '/reports',
            },
        ],
        []
    );

    // Global keyboard shortcut (Cmd+K / Ctrl+K) to focus desktop search
    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                desktopInputRef.current?.focus();
                setIsOpen(true);
            }
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, []);

    // Close when clicking outside
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
                setIsMobileSearchOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Focus mobile input when mobile search opens
    useEffect(() => {
        if (isMobileSearchOpen) {
            setTimeout(() => {
                mobileInputRef.current?.focus();
            }, 50);
        }
    }, [isMobileSearchOpen]);

    // Debounced search query with request cancellation
    useEffect(() => {
        const trimmed = query.trim();
        if (!trimmed) {
            clearResults();
            setIsLoading(false);
            setActiveIndex(0);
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
                    setResults({
                        accounts: data.accounts || [],
                        debts: data.debts || [],
                        goals: data.goals || [],
                        transactions: data.transactions || [],
                        recurring: data.recurring || [],
                        budgets: data.budgets || [],
                    });
                    setActiveIndex(0);
                }
            } catch (err: any) {
                // Ignore aborts
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        }, 160);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [query]);

    const handleSelect = (url: string) => {
        setQuery('');
        clearResults();
        setIsOpen(false);
        setIsMobileSearchOpen(false);
        router.visit(url);
    };

    const hasResults =
        results.debts.length > 0 ||
        results.accounts.length > 0 ||
        results.transactions.length > 0 ||
        results.goals.length > 0 ||
        results.recurring.length > 0 ||
        results.budgets.length > 0;

    // Flattened items for intuitive keyboard navigation
    const flatItems = useMemo(() => {
        const items: Array<{ id: string; url: string }> = [];

        if (!query.trim()) {
            quickNavItems.forEach((item) => items.push({ id: item.id, url: item.href }));
            return items;
        }

        results.accounts.forEach((acc) =>
            items.push({
                id: `acc-${acc.id}`,
                url: route('accounts.index', { search: acc.name }),
            })
        );
        results.recurring.forEach((rec) =>
            items.push({
                id: `rec-${rec.id}`,
                url: route('recurring.index', { search: rec.name }),
            })
        );
        results.budgets.forEach((b) =>
            items.push({
                id: `b-${b.id}`,
                url: route('budgets.index', { search: b.category?.name || query }),
            })
        );
        results.goals.forEach((g) =>
            items.push({
                id: `goal-${g.id}`,
                url: route('goals.index', { search: g.name }),
            })
        );
        results.debts.forEach((d) =>
            items.push({
                id: `debt-${d.id}`,
                url: route('debts.index', { search: d.name }),
            })
        );
        results.transactions.forEach((tx) =>
            items.push({
                id: `tx-${tx.id}`,
                url: route('transactions.index', { search: tx.description || tx.payee || query }),
            })
        );

        return items;
    }, [query, results, quickNavItems]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
            setIsOpen(false);
            setIsMobileSearchOpen(false);
            return;
        }

        if (e.key === 'ArrowDown') {
            if (flatItems.length > 0) {
                e.preventDefault();
                setActiveIndex((prev) => (prev + 1) % flatItems.length);
            }
            return;
        }

        if (e.key === 'ArrowUp') {
            if (flatItems.length > 0) {
                e.preventDefault();
                setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
            }
            return;
        }

        if (e.key === 'Enter') {
            e.preventDefault();
            if (flatItems.length > 0 && activeIndex >= 0 && activeIndex < flatItems.length) {
                handleSelect(flatItems[activeIndex].url);
            } else if (query.trim()) {
                handleSelect(route('transactions.index', { search: query.trim() }));
            }
        }
    };

    // Scroll active item into view
    useEffect(() => {
        if (activeIndex >= 0 && flatItems[activeIndex]) {
            const el = document.getElementById(flatItems[activeIndex].id);
            if (el) {
                el.scrollIntoView({ block: 'nearest' });
            }
        }
    }, [activeIndex, flatItems]);

    // Counter during render for exact 1-to-1 flatItems indexing
    let itemCounter = 0;

    const renderResultsContent = () => (
        <>
            {/* Quick Navigation (when query is empty) */}
            {!query.trim() && (
                <div>
                    <div className="px-3.5 py-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5 bg-slate-50 border-b border-slate-200">
                        <Sparkles className="h-3 w-3 text-slate-700" /> Quick Navigation
                    </div>
                    <div className="p-1 space-y-0.5">
                        {quickNavItems.map((item, idx) => {
                            const Icon = item.icon;
                            const isSelected = activeIndex === idx;
                            return (
                                <button
                                    id={item.id}
                                    key={item.id}
                                    type="button"
                                    onMouseEnter={() => setActiveIndex(idx)}
                                    onClick={() => handleSelect(item.href)}
                                    className={`w-full text-left px-3 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer ${
                                        isSelected
                                            ? 'bg-slate-100 border-slate-900'
                                            : 'hover:bg-slate-50 border-transparent'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                                        <div
                                            className={`p-1.5 border transition-colors shrink-0 ${
                                                isSelected
                                                    ? 'border-slate-900 bg-slate-900 text-white'
                                                    : 'border-slate-200 bg-slate-50 text-slate-600'
                                            }`}
                                        >
                                            <Icon className="h-3.5 w-3.5" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-slate-900 truncate">
                                                {item.name}
                                            </p>
                                            <p className="text-[10px] text-slate-500 font-mono truncate">
                                                {item.description}
                                            </p>
                                        </div>
                                    </div>
                                    <CornerDownLeft
                                        className={`h-3.5 w-3.5 shrink-0 transition-opacity ${
                                            isSelected ? 'text-slate-900 opacity-100' : 'opacity-0'
                                        }`}
                                    />
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Query Active: Loading State */}
            {query.trim() && isLoading && !hasResults && (
                <div className="p-4 text-center font-mono text-xs text-slate-500 flex items-center justify-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-900" />
                    <span>Searching records...</span>
                </div>
            )}

            {/* Query Active: No Results State */}
            {query.trim() && !isLoading && !hasResults && (
                <div className="p-4 text-center font-mono text-xs text-slate-500">
                    No records matching "{query}"
                </div>
            )}

            {/* Query Active: Results Lists */}
            {query.trim() && hasResults && (
                <>
                    {/* Accounts */}
                    {results.accounts.length > 0 && (
                        <div className="p-2.5">
                            <span className="px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                <Landmark className="h-3 w-3" /> Accounts ({results.accounts.length})
                            </span>
                            <div className="mt-1 space-y-0.5">
                                {results.accounts.map((acc) => {
                                    const itemIndex = itemCounter++;
                                    const isSelected = activeIndex === itemIndex;
                                    return (
                                        <button
                                            id={`acc-${acc.id}`}
                                            key={acc.id}
                                            type="button"
                                            onMouseEnter={() => setActiveIndex(itemIndex)}
                                            onClick={() =>
                                                handleSelect(route('accounts.index', { search: acc.name }))
                                            }
                                            className={`w-full text-left px-3 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer ${
                                                isSelected
                                                    ? 'bg-slate-100 border-slate-900'
                                                    : 'hover:bg-slate-50 border-transparent'
                                            }`}
                                        >
                                            <div className="min-w-0 pr-2">
                                                <p className="text-xs font-bold text-slate-900 truncate">
                                                    {acc.name}
                                                </p>
                                                <p className="text-[10px] text-slate-500 font-mono truncate">
                                                    {acc.provider || acc.type}
                                                </p>
                                            </div>
                                            <span className="text-xs font-mono font-bold text-slate-900 shrink-0">
                                                {format(acc.balance)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Recurring Schedules */}
                    {results.recurring.length > 0 && (
                        <div className="p-2.5">
                            <span className="px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                <RefreshCw className="h-3 w-3" /> Recurring Schedules ({results.recurring.length})
                            </span>
                            <div className="mt-1 space-y-0.5">
                                {results.recurring.map((item) => {
                                    const itemIndex = itemCounter++;
                                    const isSelected = activeIndex === itemIndex;
                                    return (
                                        <button
                                            id={`rec-${item.id}`}
                                            key={item.id}
                                            type="button"
                                            onMouseEnter={() => setActiveIndex(itemIndex)}
                                            onClick={() =>
                                                handleSelect(route('recurring.index', { search: item.name }))
                                            }
                                            className={`w-full text-left px-3 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer ${
                                                isSelected
                                                    ? 'bg-slate-100 border-slate-900'
                                                    : 'hover:bg-slate-50 border-transparent'
                                            }`}
                                        >
                                            <div className="min-w-0 pr-2">
                                                <p className="text-xs font-bold text-slate-900 truncate">
                                                    {item.name}
                                                </p>
                                                <p className="text-[10px] text-slate-500 font-mono truncate">
                                                    <span className="uppercase">{item.frequency}</span>
                                                    {item.next_due_date
                                                        ? ` • Next: ${formatDisplayDate(item.next_due_date)}`
                                                        : ''}
                                                    {item.account?.name ? ` • ${item.account.name}` : ''}
                                                    {item.category?.name ? ` • ${item.category.name}` : ''}
                                                </p>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <span
                                                    className={`text-xs font-mono font-bold block ${
                                                        item.type === 'income' ? 'text-emerald-700' : 'text-slate-900'
                                                    }`}
                                                >
                                                    {item.type === 'income' ? '+' : '-'}
                                                    {format(item.amount)}
                                                </span>
                                                <span
                                                    className={`text-[10px] uppercase font-mono ${
                                                        item.status === 'paused'
                                                            ? 'text-amber-700 font-bold'
                                                            : 'text-slate-600'
                                                    }`}
                                                >
                                                    {item.status}
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Budgets */}
                    {results.budgets.length > 0 && (
                        <div className="p-2.5">
                            <span className="px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                <PieChart className="h-3 w-3" /> Budgets ({results.budgets.length})
                            </span>
                            <div className="mt-1 space-y-0.5">
                                {results.budgets.map((budget) => {
                                    const itemIndex = itemCounter++;
                                    const isSelected = activeIndex === itemIndex;
                                    return (
                                        <button
                                            id={`b-${budget.id}`}
                                            key={budget.id}
                                            type="button"
                                            onMouseEnter={() => setActiveIndex(itemIndex)}
                                            onClick={() =>
                                                handleSelect(
                                                    route('budgets.index', {
                                                        search: budget.category?.name || query,
                                                    })
                                                )
                                            }
                                            className={`w-full text-left px-3 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer ${
                                                isSelected
                                                    ? 'bg-slate-100 border-slate-900'
                                                    : 'hover:bg-slate-50 border-transparent'
                                            }`}
                                        >
                                            <div className="min-w-0 pr-2">
                                                <p className="text-xs font-bold text-slate-900 truncate">
                                                    {budget.category?.name || 'Category Budget'}
                                                </p>
                                                <p className="text-[10px] text-slate-500 font-mono truncate">
                                                    {formatDisplayMonth(budget.month)}
                                                    {budget.notes ? ` • ${budget.notes}` : ''}
                                                </p>
                                            </div>
                                            <span className="text-xs font-mono font-bold text-slate-900 shrink-0">
                                                {format(budget.amount)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Goals */}
                    {results.goals.length > 0 && (
                        <div className="p-2.5">
                            <span className="px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                <Target className="h-3 w-3" /> Goals ({results.goals.length})
                            </span>
                            <div className="mt-1 space-y-0.5">
                                {results.goals.map((goal) => {
                                    const itemIndex = itemCounter++;
                                    const isSelected = activeIndex === itemIndex;
                                    return (
                                        <button
                                            id={`goal-${goal.id}`}
                                            key={goal.id}
                                            type="button"
                                            onMouseEnter={() => setActiveIndex(itemIndex)}
                                            onClick={() => handleSelect(route('goals.index', { search: goal.name }))}
                                            className={`w-full text-left px-3 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer ${
                                                isSelected
                                                    ? 'bg-slate-100 border-slate-900'
                                                    : 'hover:bg-slate-50 border-transparent'
                                            }`}
                                        >
                                            <p className="text-xs font-bold text-slate-900 truncate">
                                                {goal.name}
                                            </p>
                                            <span className="text-xs font-mono font-bold text-slate-700 shrink-0">
                                                {format(goal.current_amount)} /{' '}
                                                {format(goal.target_amount)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Debts / Liabilities */}
                    {results.debts.length > 0 && (
                        <div className="p-2.5">
                            <span className="px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                <CreditCard className="h-3 w-3" /> Liabilities ({results.debts.length})
                            </span>
                            <div className="mt-1 space-y-0.5">
                                {results.debts.map((debt) => {
                                    const itemIndex = itemCounter++;
                                    const isSelected = activeIndex === itemIndex;
                                    return (
                                        <button
                                            id={`debt-${debt.id}`}
                                            key={debt.id}
                                            type="button"
                                            onMouseEnter={() => setActiveIndex(itemIndex)}
                                            onClick={() => handleSelect(route('debts.index', { search: debt.name }))}
                                            className={`w-full text-left px-3 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer ${
                                                isSelected
                                                    ? 'bg-slate-100 border-slate-900'
                                                    : 'hover:bg-slate-50 border-transparent'
                                            }`}
                                        >
                                            <div className="min-w-0 pr-2">
                                                <p className="text-xs font-bold text-slate-900 truncate">
                                                    {debt.name}
                                                </p>
                                                <p className="text-[10px] text-slate-500 font-mono truncate">
                                                    {debt.lender_name || debt.type || 'Liability'}
                                                </p>
                                            </div>
                                            <div className="text-right shrink-0">
                                                <span className="text-xs font-mono font-bold text-rose-700 block">
                                                    {format(debt.current_balance)}
                                                </span>
                                                <span className="text-[10px] uppercase font-mono text-slate-600">
                                                    {debt.status}
                                                </span>
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Transactions */}
                    {results.transactions.length > 0 && (
                        <div className="p-2.5">
                            <span className="px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                <ArrowRight className="h-3 w-3" /> Transactions ({results.transactions.length})
                            </span>
                            <div className="mt-1 space-y-0.5">
                                {results.transactions.map((tx) => {
                                    const itemIndex = itemCounter++;
                                    const isSelected = activeIndex === itemIndex;
                                    const isIncome = tx.type === 'credit' || tx.type === 'income';
                                    return (
                                        <button
                                            id={`tx-${tx.id}`}
                                            key={tx.id}
                                            type="button"
                                            onMouseEnter={() => setActiveIndex(itemIndex)}
                                            onClick={() =>
                                                handleSelect(
                                                    route('transactions.index', {
                                                        search: tx.description || tx.payee || query,
                                                    })
                                                )
                                            }
                                            className={`w-full text-left px-3 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer ${
                                                isSelected
                                                    ? 'bg-slate-100 border-slate-900'
                                                    : 'hover:bg-slate-50 border-transparent'
                                            }`}
                                        >
                                            <div className="min-w-0 pr-2">
                                                <p className="text-xs font-bold text-slate-900 truncate">
                                                    {tx.description || tx.payee || 'Transaction'}
                                                </p>
                                                <p className="text-[10px] text-slate-500 font-mono truncate">
                                                    {formatDisplayDate(tx.transaction_date)}
                                                    {tx.account?.name ? ` • ${tx.account.name}` : ''}
                                                    {tx.category?.name ? ` • ${tx.category.name}` : ''}
                                                </p>
                                            </div>
                                            <span
                                                className={`text-xs font-mono font-bold tabular-nums shrink-0 ${
                                                    isIncome ? 'text-emerald-700' : 'text-slate-900'
                                                }`}
                                            >
                                                {isIncome ? '+' : '-'}
                                                {format(tx.amount)}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Footer: View All in Transactions (when searching) */}
            {query.trim() && (
                <div className="p-2 bg-slate-50 border-t border-slate-200">
                    <button
                        type="button"
                        onClick={() => {
                            const search = query.trim();
                            setQuery('');
                            clearResults();
                            setIsOpen(false);
                            setIsMobileSearchOpen(false);
                            router.get(route('transactions.index'), { search });
                        }}
                        className="w-full py-1.5 px-3 text-center text-xs font-mono font-bold text-slate-700 hover:text-slate-900 hover:bg-white border border-slate-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                        <span>View all matching in Transactions</span>
                        <ArrowRight className="h-3 w-3" />
                    </button>
                </div>
            )}

            {/* Keyboard Shortcuts Legend Bar */}
            <div className="px-3 py-1.5 bg-slate-100/80 border-t border-slate-200 flex items-center justify-between text-[10px] font-mono text-slate-500 select-none">
                <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1">
                        <kbd className="px-1 py-0.5 border border-slate-300 bg-white text-[9px] font-bold text-slate-700">
                            ↑
                        </kbd>
                        <kbd className="px-1 py-0.5 border border-slate-300 bg-white text-[9px] font-bold text-slate-700">
                            ↓
                        </kbd>
                        <span className="ml-0.5">navigate</span>
                    </span>
                    <span className="flex items-center gap-1">
                        <kbd className="px-1 py-0.5 border border-slate-300 bg-white text-[9px] font-bold text-slate-700">
                            ↵
                        </kbd>
                        <span className="ml-0.5">select</span>
                    </span>
                </div>
                <div className="flex items-center gap-1">
                    <kbd className="px-1 py-0.5 border border-slate-300 bg-white text-[9px] font-bold text-slate-700">
                        ESC
                    </kbd>
                    <span className="ml-0.5">close</span>
                </div>
            </div>
        </>
    );

    return (
        <div ref={containerRef} className="relative">
            {/* Desktop Topbar Input Trigger */}
            <div className="relative hidden sm:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                <input
                    ref={desktopInputRef}
                    type="text"
                    placeholder="Search records, debts, recurring..."
                    aria-label="Search records, debts, recurring..."
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        setIsOpen(true);
                    }}
                    onFocus={() => {
                        setIsOpen(true);
                    }}
                    onKeyDown={handleKeyDown}
                    className="h-9 w-44 md:w-60 lg:w-80 rounded-lg border border-slate-200 bg-slate-50/70 pl-9 pr-14 text-xs text-slate-900 focus:bg-white focus:border-slate-900 focus:outline-none transition-colors placeholder:text-slate-400"
                />
                {isLoading ? (
                    <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 animate-spin pointer-events-none" />
                ) : query ? (
                    <button
                        type="button"
                        onClick={() => {
                            setQuery('');
                            clearResults();
                            setActiveIndex(0);
                        }}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
                    >
                        <X className="h-3 w-3" />
                    </button>
                ) : (
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                        <kbd className="px-1.5 py-0.5 rounded text-[9px] font-medium text-slate-400 border border-slate-200 bg-white uppercase">
                            Ctrl K
                        </kbd>
                    </div>
                )}

                {/* Desktop Dropdown - Directly Anchored Beneath Desktop Input */}
                {isOpen && (
                    <div className="absolute top-full left-0 mt-2 w-[360px] md:w-[440px] max-h-[70vh] overflow-y-auto rounded-xl bg-white border border-slate-200 shadow-xl z-50 font-sans divide-y divide-slate-100">
                        {renderResultsContent()}
                    </div>
                )}
            </div>

            {/* Mobile Topbar Trigger (Icon Button) */}
            <button
                type="button"
                onClick={() => {
                    setIsMobileSearchOpen(true);
                    setIsOpen(true);
                }}
                className="sm:hidden p-2 rounded-lg text-slate-700 hover:text-slate-900 border border-slate-200 bg-white cursor-pointer shrink-0"
                aria-label="Open search bar"
            >
                <Search className="h-4 w-4" />
            </button>

            {/* Mobile Full-Width Search Header & Dropdown */}
            {isMobileSearchOpen && (
                <div className="sm:hidden fixed inset-x-0 top-0 z-[60] bg-white">
                    <div className="h-16 px-3 border-b border-slate-200 bg-white flex items-center gap-2">
                        <Search className="h-4 w-4 text-slate-400 shrink-0" />
                        <input
                            ref={mobileInputRef}
                            type="text"
                            placeholder="Search records, debts, recurring..."
                            aria-label="Search records, debts, recurring..."
                            value={query}
                            onChange={(e) => {
                                setQuery(e.target.value);
                                setIsOpen(true);
                            }}
                            onKeyDown={handleKeyDown}
                            className="flex-1 text-xs font-mono border-none outline-none focus:ring-0 p-0 text-slate-900 placeholder:text-slate-400 bg-white"
                        />
                        {isLoading && (
                            <Loader2 className="h-3.5 w-3.5 text-slate-400 animate-spin shrink-0" />
                        )}
                        <button
                            type="button"
                            onClick={() => {
                                setIsMobileSearchOpen(false);
                                setIsOpen(false);
                                setQuery('');
                                clearResults();
                            }}
                            className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
                            aria-label="Close search"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Mobile Dropdown Results List */}
                    {isOpen && (
                        <div className="border-b-2 border-slate-900 bg-white shadow-2xl max-h-[calc(100vh-8rem)] overflow-y-auto font-sans divide-y divide-slate-100">
                            {renderResultsContent()}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
