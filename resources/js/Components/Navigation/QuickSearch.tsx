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
    formatCurrency,
    formatDisplayDate,
    formatDisplayMonth,
} from '@/lib/formatters';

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

    const inputRef = useRef<HTMLInputElement>(null);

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

    // Global keyboard shortcut (Cmd+K / Ctrl+K) to toggle search modal
    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setIsOpen((prev) => !prev);
            }
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, []);

    // Focus input whenever modal opens
    useEffect(() => {
        if (isOpen) {
            setTimeout(() => {
                inputRef.current?.focus();
            }, 50);
        } else {
            setQuery('');
            clearResults();
            setActiveIndex(0);
        }
    }, [isOpen]);

    // Lock body scroll when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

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
        setIsOpen(false);
        router.visit(url);
    };

    const hasResults =
        results.debts.length > 0 ||
        results.accounts.length > 0 ||
        results.transactions.length > 0 ||
        results.goals.length > 0 ||
        results.recurring.length > 0 ||
        results.budgets.length > 0;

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

    // Flattened items for intuitive Arrow Up / Arrow Down / Enter navigation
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

    // Keyboard navigation (ArrowDown, ArrowUp, Enter, Escape)
    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') {
            setIsOpen(false);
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

    // Scroll active item into view seamlessly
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

    return (
        <>
            {/* Desktop Topbar Trigger */}
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="hidden sm:flex h-9 w-44 md:w-56 lg:w-72 px-3 border border-slate-200 bg-background hover:bg-white hover:border-slate-400 text-xs font-mono text-slate-400 items-center justify-between transition-colors cursor-pointer text-left shrink-0"
                aria-label="Open search dialog"
            >
                <span className="flex items-center gap-2 truncate">
                    <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">Search records...</span>
                </span>
                <kbd className="px-1.5 py-0.5 text-[9px] font-mono font-bold text-slate-500 border border-slate-200 bg-slate-50 uppercase shrink-0">
                    Ctrl K
                </kbd>
            </button>

            {/* Mobile Topbar Trigger (Icon Button) */}
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="sm:hidden p-2 text-slate-700 hover:text-slate-900 border border-slate-300 bg-white cursor-pointer transition-colors flex items-center justify-center shrink-0"
                aria-label="Open search"
            >
                <Search className="h-4 w-4 text-slate-700" />
            </button>

            {/* Spotlight Command Palette Modal */}
            {isOpen && (
                <div className="fixed inset-0 z-[60] flex items-start justify-center pt-8 sm:pt-16 md:pt-20 px-3 sm:px-4">
                    {/* Dark Backdrop Overlay */}
                    <div
                        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs transition-opacity animate-in fade-in duration-150"
                        onClick={() => setIsOpen(false)}
                    />

                    {/* Modal Dialog Container */}
                    <div className="relative w-full max-w-2xl bg-white border-2 border-slate-900 shadow-[8px_8px_0px_0px_rgba(15,23,42,1)] overflow-hidden flex flex-col font-sans max-h-[82vh] z-10 animate-in fade-in zoom-in-95 duration-150">
                        {/* Search Input Bar */}
                        <div className="flex items-center px-4 py-3.5 border-b-2 border-slate-900 bg-white gap-3 shrink-0">
                            <Search className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400 shrink-0" />
                            <input
                                ref={inputRef}
                                type="text"
                                placeholder="Search accounts, debts, recurring, budgets, ledger..."
                                aria-label="Search records, debts, recurring, budgets"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={handleKeyDown}
                                className="w-full text-xs sm:text-sm font-mono border-none outline-none focus:ring-0 p-0 text-slate-900 placeholder:text-slate-400 placeholder:font-sans bg-transparent"
                            />
                            {isLoading ? (
                                <Loader2 className="h-4 w-4 text-slate-400 animate-spin shrink-0" />
                            ) : query ? (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setQuery('');
                                        clearResults();
                                        setActiveIndex(0);
                                        inputRef.current?.focus();
                                    }}
                                    className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer transition-colors shrink-0"
                                    aria-label="Clear query"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            ) : (
                                <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-bold text-slate-400 border border-slate-200 bg-slate-50 uppercase shrink-0">
                                    ESC
                                </kbd>
                            )}
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="sm:hidden p-1 text-slate-500 hover:text-slate-900 cursor-pointer shrink-0"
                                aria-label="Close search"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Modal Body (Scrollable) */}
                        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
                            {/* Empty Query: Single-Column Quick Navigation */}
                            {!query.trim() && (
                                <div className="p-3">
                                    <div className="px-3 py-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                                        <Sparkles className="h-3 w-3 text-slate-600" /> Quick Navigation
                                    </div>
                                    <div className="mt-1 space-y-0.5">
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
                                                    className={`w-full text-left px-3 py-2.5 flex items-center justify-between border-l-4 transition-colors cursor-pointer group ${
                                                        isSelected
                                                            ? 'bg-slate-100 border-slate-900'
                                                            : 'hover:bg-slate-50 border-transparent'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0 pr-2">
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
                                <div className="p-8 text-center font-mono text-xs text-slate-500 flex items-center justify-center gap-2">
                                    <Loader2 className="h-4 w-4 animate-spin text-slate-900" />
                                    <span>Searching records across all modules...</span>
                                </div>
                            )}

                            {/* Query Active: No Results State */}
                            {query.trim() && !isLoading && !hasResults && (
                                <div className="p-8 text-center space-y-3">
                                    <p className="text-xs font-mono text-slate-500">
                                        No matching records found for{' '}
                                        <span className="font-bold text-slate-900">"{query}"</span>
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleSelect(route('transactions.index', { search: query.trim() }))
                                        }
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-mono font-bold uppercase bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                                    >
                                        <ArrowRight className="h-3.5 w-3.5" />
                                        <span>Search Entire Ledger for "{query}"</span>
                                    </button>
                                </div>
                            )}

                            {/* Query Active: Results Lists */}
                            {query.trim() && hasResults && (
                                <>
                                    {/* Accounts */}
                                    {results.accounts.length > 0 && (
                                        <div className="p-2.5">
                                            <span className="px-3 py-1 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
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
                                                                handleSelect(
                                                                    route('accounts.index', { search: acc.name })
                                                                )
                                                            }
                                                            className={`w-full text-left px-3.5 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer group ${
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
                                                                {formatCurrency(acc.balance)}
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
                                            <span className="px-3 py-1 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                                <RefreshCw className="h-3 w-3" /> Recurring Schedules (
                                                {results.recurring.length})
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
                                                                handleSelect(
                                                                    route('recurring.index', { search: item.name })
                                                                )
                                                            }
                                                            className={`w-full text-left px-3.5 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer group ${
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
                                                                        ? ` • Next: ${formatDisplayDate(
                                                                              item.next_due_date
                                                                          )}`
                                                                        : ''}
                                                                    {item.account?.name
                                                                        ? ` • ${item.account.name}`
                                                                        : ''}
                                                                    {item.category?.name
                                                                        ? ` • ${item.category.name}`
                                                                        : ''}
                                                                </p>
                                                            </div>
                                                            <div className="text-right shrink-0">
                                                                <span
                                                                    className={`text-xs font-mono font-bold block ${
                                                                        item.type === 'income'
                                                                            ? 'text-emerald-700'
                                                                            : 'text-slate-900'
                                                                    }`}
                                                                >
                                                                    {item.type === 'income' ? '+' : '-'}
                                                                    {formatCurrency(item.amount)}
                                                                </span>
                                                                <span
                                                                    className={`text-[9px] uppercase font-mono ${
                                                                        item.status === 'paused'
                                                                            ? 'text-amber-700 font-bold'
                                                                            : 'text-slate-400'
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
                                            <span className="px-3 py-1 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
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
                                                            className={`w-full text-left px-3.5 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer group ${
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
                                                                {formatCurrency(budget.amount)}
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
                                            <span className="px-3 py-1 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                                <Target className="h-3 w-3" /> Goals ({results.goals.length})
                                            </span>
                                            <div className="mt-1 space-y-0.5">
                                                {results.goals.map((goal) => {
                                                    const itemIndex = itemCounter++;
                                                    const isSelected = activeIndex === itemIndex;
                                                    const pct =
                                                        goal.target_amount > 0
                                                            ? Math.min(
                                                                  100,
                                                                  Math.round(
                                                                      (goal.current_amount / goal.target_amount) * 100
                                                                  )
                                                              )
                                                            : 0;
                                                    return (
                                                        <button
                                                            id={`goal-${goal.id}`}
                                                            key={goal.id}
                                                            type="button"
                                                            onMouseEnter={() => setActiveIndex(itemIndex)}
                                                            onClick={() =>
                                                                handleSelect(
                                                                    route('goals.index', { search: goal.name })
                                                                )
                                                            }
                                                            className={`w-full text-left px-3.5 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer group ${
                                                                isSelected
                                                                    ? 'bg-slate-100 border-slate-900'
                                                                    : 'hover:bg-slate-50 border-transparent'
                                                            }`}
                                                        >
                                                            <div className="min-w-0 pr-2">
                                                                <p className="text-xs font-bold text-slate-900 truncate">
                                                                    {goal.name}
                                                                </p>
                                                                <p className="text-[10px] text-slate-500 font-mono truncate">
                                                                    {pct}% funded • {goal.status}
                                                                </p>
                                                            </div>
                                                            <span className="text-xs font-mono font-bold text-slate-700 shrink-0">
                                                                {formatCurrency(goal.current_amount)} /{' '}
                                                                {formatCurrency(goal.target_amount)}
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
                                            <span className="px-3 py-1 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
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
                                                            onClick={() =>
                                                                handleSelect(
                                                                    route('debts.index', { search: debt.name })
                                                                )
                                                            }
                                                            className={`w-full text-left px-3.5 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer group ${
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
                                                                    {formatCurrency(debt.current_balance)}
                                                                </span>
                                                                <span className="text-[9px] uppercase font-mono text-slate-400">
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
                                            <span className="px-3 py-1 text-[9px] font-mono font-bold uppercase tracking-widest text-slate-500 flex items-center gap-1.5">
                                                <ArrowRight className="h-3 w-3" /> Transactions (
                                                {results.transactions.length})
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
                                                            className={`w-full text-left px-3.5 py-2 flex items-center justify-between border-l-4 transition-colors cursor-pointer group ${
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
                                                                {formatCurrency(tx.amount)}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Footer: View All in Transactions */}
                        {query.trim() && (
                            <div className="p-2 bg-slate-50 border-t border-slate-200 shrink-0">
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleSelect(route('transactions.index', { search: query.trim() }))
                                    }
                                    className="w-full py-1.5 px-3 text-center text-xs font-mono font-bold text-slate-700 hover:text-slate-900 hover:bg-white border border-slate-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <span>View all matching in Transactions</span>
                                    <ArrowRight className="h-3 w-3" />
                                </button>
                            </div>
                        )}

                        {/* Keyboard Shortcuts Legend Bar */}
                        <div className="px-4 py-2 bg-slate-100 border-t border-slate-200 flex items-center justify-between text-[10px] font-mono text-slate-500 select-none shrink-0">
                            <div className="flex items-center gap-2.5">
                                <span className="flex items-center gap-1">
                                    <kbd className="px-1 py-0.2 border border-slate-300 bg-white text-[9px] font-bold text-slate-700">
                                        ↑
                                    </kbd>
                                    <kbd className="px-1 py-0.2 border border-slate-300 bg-white text-[9px] font-bold text-slate-700">
                                        ↓
                                    </kbd>
                                    <span className="ml-0.5">navigate</span>
                                </span>
                                <span className="flex items-center gap-1">
                                    <kbd className="px-1 py-0.2 border border-slate-300 bg-white text-[9px] font-bold text-slate-700">
                                        ↵
                                    </kbd>
                                    <span className="ml-0.5">select</span>
                                </span>
                            </div>
                            <div className="flex items-center gap-1">
                                <kbd className="px-1 py-0.2 border border-slate-300 bg-white text-[9px] font-bold text-slate-700">
                                    ESC
                                </kbd>
                                <span className="ml-0.5">close</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
