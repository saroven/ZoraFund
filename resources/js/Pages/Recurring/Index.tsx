import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Plus,
    RefreshCw,
    Clock,
    Edit2,
    Trash2,
    X,
    CheckCircle2,
    Pause,
    Play,
    AlertCircle,
    Calendar,
    CreditCard,
    ArrowRight,
    TrendingUp,
    TrendingDown,
    Zap,
    Check,
    Repeat,
    DollarSign,
    Layers
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import DatePicker from '@/Components/DatePicker';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import DataView, { Column } from '@/Components/DataView';
import StatusPill from '@/Components/StatusPill';
import CategoryModal from '@/Components/CategoryModal';
import { formatCurrency, formatDisplayDate } from '@/lib/formatters';

interface Account {
    id: string;
    name: string;
    type: string;
    balance?: number;
}

interface Category {
    id: string;
    name: string;
    type: string;
    color?: string | null;
    is_system?: boolean;
}

interface RecurringItem {
    id: string;
    type: 'expense' | 'income' | 'transfer';
    name: string;
    description: string | null;
    amount: number;
    frequency: 'daily' | 'weekly' | 'fortnightly' | 'monthly' | 'quarterly' | 'yearly';
    billing_day: number | null;
    next_due_date: string;
    last_paid_date: string | null;
    end_date: string | null;
    total_cycles: number | null;
    cycles_completed: number;
    status: 'active' | 'paused' | 'completed' | 'cancelled';
    auto_record: boolean;
    reminder_days: number;
    account_id: string | null;
    account?: Account | null;
    to_account_id: string | null;
    to_account?: Account | null;
    category_id: string | null;
    category?: Category | null;
    days_until_due: number;
    is_overdue: boolean;
    is_due_soon: boolean;
    monthly_amount: number;
    yearly_amount: number;
}

interface Summary {
    active_count: number;
    overdue_count: number;
    due_soon_count: number;
    monthly_inflow: number;
    monthly_outflow: number;
    monthly_expense: number;
    monthly_transfer: number;
    net_monthly: number;
    total_count: number;
    expense_count: number;
    income_count: number;
    transfer_count: number;
    paused_count: number;
    completed_count: number;
}

interface Props {
    recurringTransactions: RecurringItem[];
    summary: Summary;
    accounts: Account[];
    categories: Category[];
    customCategories?: Category[];
}

export default function Index({
    recurringTransactions = [],
    summary,
    accounts = [],
    categories = [],
    customCategories: propCustomCategories
}: Props) {
    const pageProps = usePage().props as any;
    const { url } = usePage();
    const customCategories: Category[] = propCustomCategories || pageProps.customCategories || [];

    const [searchQuery, setSearchQuery] = useState(() =>
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('search') || '' : ''
    );

    useEffect(() => {
        try {
            const param = new URL(url as string, window.location.origin).searchParams.get('search') || '';
            setSearchQuery(param);
        } catch {
            /* keep */
        }
    }, [url]);

    const [selectedTab, setSelectedTab] = useState<string>('all');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<RecurringItem | null>(null);

    const totals: Summary = summary ?? {
        active_count: 0,
        overdue_count: 0,
        due_soon_count: 0,
        monthly_inflow: 0,
        monthly_outflow: 0,
        monthly_expense: 0,
        monthly_transfer: 0,
        net_monthly: 0,
        total_count: 0,
        expense_count: 0,
        income_count: 0,
        transfer_count: 0,
        paused_count: 0,
        completed_count: 0,
    };

    // Form state
    const form = useForm({
        type: 'expense' as 'expense' | 'income' | 'transfer',
        name: '',
        description: '',
        amount: '',
        category_id: '',
        frequency: 'monthly',
        billing_day: '',
        next_due_date: new Date().toISOString().split('T')[0],
        end_date: '',
        total_cycles: '',
        reminder_days: '3',
        auto_record: false,
        account_id: '',
        to_account_id: '',
    });

    const openCreateModal = (type: 'expense' | 'income' | 'transfer' = 'expense') => {
        setEditingItem(null);
        form.reset();
        form.setData({
            type,
            name: '',
            description: '',
            amount: '',
            category_id: '',
            frequency: 'monthly',
            billing_day: '',
            next_due_date: new Date().toISOString().split('T')[0],
            end_date: '',
            total_cycles: '',
            reminder_days: '3',
            auto_record: false,
            account_id: accounts.length > 0 ? accounts[0].id : '',
            to_account_id: accounts.length > 1 ? accounts[1].id : '',
        });
        form.clearErrors();
        setIsModalOpen(true);
    };

    const openEditModal = (item: RecurringItem) => {
        setEditingItem(item);
        form.setData({
            type: item.type,
            name: item.name,
            description: item.description || '',
            amount: item.amount.toString(),
            category_id: item.category_id || '',
            frequency: item.frequency,
            billing_day: item.billing_day ? item.billing_day.toString() : '',
            next_due_date: item.next_due_date.split('T')[0],
            end_date: item.end_date ? item.end_date.split('T')[0] : '',
            total_cycles: item.total_cycles ? item.total_cycles.toString() : '',
            reminder_days: item.reminder_days ? item.reminder_days.toString() : '3',
            auto_record: item.auto_record,
            account_id: item.account_id || '',
            to_account_id: item.to_account_id || '',
        });
        form.clearErrors();
        setIsModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingItem) {
            form.put(route('recurring.update', editingItem.id), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    form.reset();
                },
            });
        } else {
            form.post(route('recurring.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    form.reset();
                },
            });
        }
    };

    const handleDelete = (item: RecurringItem) => {
        if (confirm(`Are you sure you want to remove recurring schedule "${item.name}"?`)) {
            router.delete(route('recurring.destroy', item.id));
        }
    };

    // Settle Modal State
    const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
    const [settleItem, setSettleItem] = useState<RecurringItem | null>(null);

    const settleForm = useForm({
        settle_date: new Date().toISOString().split('T')[0],
        account_id: '',
        to_account_id: '',
        record_transaction: true,
    });

    const openSettleModal = (item: RecurringItem) => {
        setSettleItem(item);
        const defaultAccount = item.account_id || (accounts.length > 0 ? accounts[0].id : '');
        const defaultToAccount = item.to_account_id || (accounts.length > 1 ? accounts[1].id : '');
        settleForm.setData({
            settle_date: new Date().toISOString().split('T')[0],
            account_id: defaultAccount,
            to_account_id: defaultToAccount,
            record_transaction: accounts.length > 0,
        });
        settleForm.clearErrors();
        setIsSettleModalOpen(true);
    };

    const closeSettleModal = () => {
        setIsSettleModalOpen(false);
        setSettleItem(null);
        settleForm.reset();
    };

    const handleSettleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!settleItem) return;

        settleForm.post(route('recurring.settle', settleItem.id), {
            onSuccess: () => closeSettleModal(),
        });
    };

    const handleToggleStatus = (item: RecurringItem) => {
        router.post(route('recurring.toggle-status', item.id));
    };

    // Filter tabs counts
    const tabCounts = useMemo(() => {
        const counts = {
            all: recurringTransactions.length,
            expense: 0,
            income: 0,
            transfer: 0,
            action_required: 0,
            inactive: 0,
        };
        recurringTransactions.forEach((item) => {
            if (item.type === 'expense') counts.expense++;
            if (item.type === 'income') counts.income++;
            if (item.type === 'transfer') counts.transfer++;
            if (item.status === 'active' && (item.is_overdue || item.is_due_soon)) {
                counts.action_required++;
            }
            if (item.status === 'paused' || item.status === 'completed' || item.status === 'cancelled') {
                counts.inactive++;
            }
        });
        return counts;
    }, [recurringTransactions]);

    // Filter items
    const filteredItems = useMemo(() => {
        return recurringTransactions.filter((item) => {
            const matchesSearch =
                item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (item.account && item.account.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (item.to_account && item.to_account.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (item.category && item.category.name.toLowerCase().includes(searchQuery.toLowerCase()));

            const matchesCategory =
                selectedCategory === 'all' ||
                (selectedCategory === '' && !item.category_id) ||
                (item.category_id || '') === selectedCategory;

            let matchesTab = true;
            if (selectedTab === 'expense') matchesTab = item.type === 'expense';
            else if (selectedTab === 'income') matchesTab = item.type === 'income';
            else if (selectedTab === 'transfer') matchesTab = item.type === 'transfer';
            else if (selectedTab === 'action_required') {
                matchesTab = item.status === 'active' && (item.is_overdue || item.is_due_soon);
            } else if (selectedTab === 'inactive') {
                matchesTab = item.status === 'paused' || item.status === 'completed' || item.status === 'cancelled';
            }

            return matchesSearch && matchesCategory && matchesTab;
        });
    }, [recurringTransactions, searchQuery, selectedCategory, selectedTab]);

    const frequencyLabels: Record<string, string> = {
        daily: 'Daily',
        weekly: 'Weekly',
        fortnightly: 'Fortnightly',
        monthly: 'Monthly',
        quarterly: 'Quarterly',
        yearly: 'Yearly',
    };

    const typeBadge = (type: 'expense' | 'income' | 'transfer') => {
        switch (type) {
            case 'expense':
                return (
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-rose-200 bg-rose-50 text-rose-700 uppercase">
                        EXPENSE
                    </span>
                );
            case 'income':
                return (
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-emerald-200 bg-emerald-50 text-emerald-700 uppercase">
                        INCOME
                    </span>
                );
            case 'transfer':
                return (
                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-indigo-200 bg-indigo-50 text-indigo-700 uppercase">
                        TRANSFER
                    </span>
                );
        }
    };

    // Columns Definition
    const columns: Column<RecurringItem>[] = [
        {
            key: 'name',
            header: 'Commitment & Classification',
            render: (item) => (
                <div className="space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                        {typeBadge(item.type)}
                        <h4 className="font-serif font-bold text-slate-900 text-sm">{item.name}</h4>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-300 bg-background text-slate-700 uppercase">
                            {frequencyLabels[item.frequency] || item.frequency}
                        </span>
                        {item.auto_record && (
                            <span
                                className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-900 bg-slate-900 text-white uppercase inline-flex items-center gap-0.5"
                                title="Auto-records directly in ledger at 02:00 AM on due date"
                            >
                                <Zap className="h-2.5 w-2.5" />
                                <span>Auto</span>
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                        {item.type === 'transfer' ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-indigo-600 font-semibold">
                                <span>{item.account?.name || 'Account'}</span>
                                <ArrowRight className="h-3 w-3" />
                                <span>{item.to_account?.name || 'Destination'}</span>
                            </span>
                        ) : item.category ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600">
                                {item.category.color && (
                                    <span
                                        className="h-2 w-2 rounded-full inline-block shrink-0"
                                        style={{ backgroundColor: item.category.color }}
                                    />
                                )}
                                <span>{item.category.name}</span>
                            </span>
                        ) : (
                            <span className="font-mono text-[11px] text-slate-400">Uncategorized</span>
                        )}
                        {item.description && (
                            <span className="truncate max-w-xs text-slate-400" title={item.description}>
                                • {item.description}
                            </span>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: 'amount',
            header: 'Flow Amount',
            align: 'right',
            render: (item) => (
                <div className="space-y-0.5 font-mono text-xs">
                    <span
                        className={`font-bold tabular-nums block text-sm ${
                            item.type === 'income'
                                ? 'text-emerald-600'
                                : 'text-slate-900'
                        }`}
                    >
                        {item.type === 'income' ? '+' : '-'}
                        {formatCurrency(item.amount)}
                    </span>
                    <span className="text-[10px] text-slate-500 uppercase block">
                        /{item.frequency}
                        {item.frequency !== 'monthly' && (
                            <span className="text-slate-400 ml-1">
                                (~{formatCurrency(item.monthly_amount)}/mo)
                            </span>
                        )}
                    </span>
                </div>
            ),
        },
        {
            key: 'schedule',
            header: 'Schedule & Cadence',
            render: (item) => (
                <div className="space-y-1 font-mono text-xs">
                    <div className="flex items-center gap-1.5 text-slate-900 font-bold">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span>{formatDisplayDate(item.next_due_date)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        {item.status === 'completed' ? (
                            <StatusPill variant="success" className="text-[10px] py-0 px-1.5">
                                Completed
                            </StatusPill>
                        ) : item.status === 'paused' ? (
                            <StatusPill variant="warning" className="text-[10px] py-0 px-1.5">
                                Paused
                            </StatusPill>
                        ) : item.is_overdue ? (
                            <StatusPill variant="danger" className="gap-1 text-[10px] py-0 px-1.5">
                                <AlertCircle className="h-2.5 w-2.5" />
                                <span>Overdue by {Math.abs(item.days_until_due)}d</span>
                            </StatusPill>
                        ) : item.is_due_soon ? (
                            <StatusPill variant="warning" className="gap-1 text-[10px] py-0 px-1.5">
                                <Clock className="h-2.5 w-2.5" />
                                <span>Due in {item.days_until_due}d</span>
                            </StatusPill>
                        ) : (
                            <StatusPill variant="neutral" className="text-[10px] py-0 px-1.5 text-slate-600">
                                In {item.days_until_due} days
                            </StatusPill>
                        )}
                    </div>
                    {item.total_cycles !== null && (
                        <div className="text-[10px] text-slate-500 font-mono">
                            Cycle {item.cycles_completed} / {item.total_cycles} (
                            {Math.round((item.cycles_completed / item.total_cycles) * 100)}%)
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'account',
            header: 'Linked Account(s)',
            render: (item) => (
                <div className="font-mono text-xs">
                    {item.type === 'transfer' ? (
                        <div className="space-y-0.5">
                            <span className="text-slate-500 text-[10px] block">FROM</span>
                            <span className="font-bold text-slate-900 block">{item.account?.name || '—'}</span>
                            <span className="text-slate-500 text-[10px] block mt-1">TO</span>
                            <span className="font-bold text-indigo-700 block">{item.to_account?.name || '—'}</span>
                        </div>
                    ) : item.account ? (
                        <div className="space-y-0.5">
                            <span className="font-bold text-slate-900 block flex items-center gap-1">
                                <CreditCard className="h-3 w-3 text-slate-400" />
                                <span>{item.account.name}</span>
                            </span>
                            <span className="text-[10px] text-slate-500 uppercase block">
                                {item.account.type}
                            </span>
                        </div>
                    ) : (
                        <span className="text-slate-400 italic text-[11px]">Unlinked Account</span>
                    )}
                </div>
            ),
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (item) => (
                <div className="flex items-center justify-end gap-1.5 font-mono">
                    {item.status === 'active' && (
                        <button
                            type="button"
                            onClick={() => openSettleModal(item)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold border border-slate-900 bg-white text-slate-900 hover:bg-slate-900 hover:text-white transition-colors cursor-pointer"
                            title="Settle / Record this schedule now"
                        >
                            <Check className="h-3.5 w-3.5" />
                            <span>Settle</span>
                        </button>
                    )}

                    {item.status !== 'cancelled' && item.status !== 'completed' && (
                        <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            className="p-1.5 border border-slate-300 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-900 transition-colors cursor-pointer"
                            title={item.status === 'active' ? 'Pause Schedule' : 'Resume Schedule'}
                        >
                            {item.status === 'active' ? (
                                <Pause className="h-3.5 w-3.5" />
                            ) : (
                                <Play className="h-3.5 w-3.5" />
                            )}
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="p-1.5 border border-slate-300 bg-white text-slate-600 hover:text-slate-900 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Edit Schedule"
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>

                    <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-1.5 border border-slate-300 bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-600 transition-colors cursor-pointer"
                        title="Delete Schedule"
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            ),
        },
    ];

    // Card Renderer for Grid Mode
    const renderCard = (item: RecurringItem) => {
        return (
            <div
                key={item.id}
                className="border-2 border-slate-900 bg-white p-5 space-y-4 hover:shadow-[4px_4px_0px_0px_rgba(15,23,42,1)] transition-all flex flex-col justify-between"
            >
                <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {typeBadge(item.type)}
                                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 border border-slate-300 bg-slate-50 text-slate-700 uppercase">
                                    {frequencyLabels[item.frequency] || item.frequency}
                                </span>
                                {item.auto_record && (
                                    <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-900 bg-slate-900 text-white uppercase inline-flex items-center gap-0.5">
                                        <Zap className="h-2.5 w-2.5" />
                                        <span>Auto</span>
                                    </span>
                                )}
                            </div>
                            <h3 className="font-serif font-bold text-slate-900 text-base">{item.name}</h3>
                        </div>
                        <div className="text-right">
                            <span
                                className={`font-mono text-lg font-bold block tabular-nums ${
                                    item.type === 'income' ? 'text-emerald-600' : 'text-slate-900'
                                }`}
                            >
                                {item.type === 'income' ? '+' : '-'}
                                {formatCurrency(item.amount)}
                            </span>
                            <span className="font-mono text-[10px] text-slate-500 uppercase block">
                                /{item.frequency}
                            </span>
                        </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-mono">
                        <div className="text-slate-500">
                            {item.type === 'transfer' ? (
                                <span className="text-indigo-600 font-bold">
                                    {item.account?.name} ➔ {item.to_account?.name}
                                </span>
                            ) : item.category ? (
                                <span className="inline-flex items-center gap-1">
                                    {item.category.color && (
                                        <span
                                            className="h-2 w-2 rounded-full inline-block"
                                            style={{ backgroundColor: item.category.color }}
                                        />
                                    )}
                                    <span>{item.category.name}</span>
                                </span>
                            ) : (
                                <span className="text-slate-400">Uncategorized</span>
                            )}
                        </div>
                        <div>
                            {item.status === 'completed' ? (
                                <StatusPill variant="success" className="text-[10px] py-0 px-1.5">
                                    Completed
                                </StatusPill>
                            ) : item.status === 'paused' ? (
                                <StatusPill variant="warning" className="text-[10px] py-0 px-1.5">
                                    Paused
                                </StatusPill>
                            ) : item.is_overdue ? (
                                <StatusPill variant="danger" className="text-[10px] py-0 px-1.5">
                                    Overdue {Math.abs(item.days_until_due)}d
                                </StatusPill>
                            ) : item.is_due_soon ? (
                                <StatusPill variant="warning" className="text-[10px] py-0 px-1.5">
                                    Due in {item.days_until_due}d
                                </StatusPill>
                            ) : (
                                <span className="text-slate-500 text-[10px]">
                                    Next: {formatDisplayDate(item.next_due_date)}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2 font-mono text-xs">
                    {item.status === 'active' ? (
                        <button
                            type="button"
                            onClick={() => openSettleModal(item)}
                            className="flex-1 py-1.5 px-3 border border-slate-900 bg-slate-900 text-white font-bold hover:bg-white hover:text-slate-900 transition-colors text-center cursor-pointer"
                        >
                            Settle Now
                        </button>
                    ) : (
                        <span className="text-slate-400 text-xs italic">
                            {item.status === 'completed' ? 'Lifecycle Finished' : 'Paused Schedule'}
                        </span>
                    )}

                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="p-1.5 border border-slate-300 hover:border-slate-900 text-slate-700 cursor-pointer"
                            title="Edit Schedule"
                        >
                            <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="p-1.5 border border-slate-300 hover:border-rose-600 text-rose-600 cursor-pointer"
                            title="Delete Schedule"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <AppLayout header="Recurring Commitments">
            <Head title="Recurring Cashflow & Schedules" />

            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
                {/* Header Title & Superhead */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                            CASHFLOW & RECURRING ENGINE
                        </span>
                        <h1 className="font-serif text-3xl md:text-4xl font-bold text-slate-900 mt-1">
                            Recurring Commitments
                        </h1>
                        <p className="text-xs font-mono text-slate-600 mt-1">
                            Automated schedule and ledger synchronization for recurring expenses, salaries, and standing orders.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <PrimaryButton
                            onClick={() => openCreateModal('expense')}
                            className="flex items-center gap-2 text-xs font-mono uppercase"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Add Recurring Schedule</span>
                        </PrimaryButton>
                    </div>
                </div>

                {/* 4-KPI Brutalist Cashflow Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    {/* KPI 1: Net Monthly Cashflow */}
                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">
                            NET MONTHLY RECURRING
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span
                                className={`text-2xl font-mono font-bold tabular-nums ${
                                    totals.net_monthly >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                }`}
                            >
                                {totals.net_monthly >= 0 ? '+' : ''}
                                {formatCurrency(totals.net_monthly)}
                            </span>
                        </div>
                        <p className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-100">
                            Inflow minus outflow per month
                        </p>
                    </div>

                    {/* KPI 2: Recurring Outflow */}
                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">
                            MONTHLY OUTFLOW
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-mono font-bold tabular-nums text-slate-900">
                                {formatCurrency(totals.monthly_outflow)}
                            </span>
                        </div>
                        <p className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-100">
                            {totals.expense_count} Bills • {totals.transfer_count} Transfers
                        </p>
                    </div>

                    {/* KPI 3: Recurring Inflow */}
                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">
                            MONTHLY INFLOW
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span className="text-2xl font-mono font-bold tabular-nums text-emerald-600">
                                +{formatCurrency(totals.monthly_inflow)}
                            </span>
                        </div>
                        <p className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-100">
                            {totals.income_count} Active Income Stream(s)
                        </p>
                    </div>

                    {/* KPI 4: Action Required */}
                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">
                            ACTION REQUIRED
                        </span>
                        <div className="flex items-baseline gap-2">
                            <span
                                className={`text-2xl font-mono font-bold tabular-nums ${
                                    totals.overdue_count > 0 ? 'text-rose-600' : 'text-slate-900'
                                }`}
                            >
                                {totals.overdue_count + totals.due_soon_count}
                            </span>
                            <span className="text-xs font-mono text-slate-500">pending</span>
                        </div>
                        <p className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-100">
                            {totals.overdue_count} Overdue • {totals.due_soon_count} Due Soon
                        </p>
                    </div>
                </div>

                {/* Detached Filter Tabs Bar */}
                <div className="border-b border-slate-200">
                    <div className="flex items-center gap-2 overflow-x-auto pb-3 font-mono text-xs">
                        {[
                            { id: 'all', label: `All Schedules (${tabCounts.all})` },
                            { id: 'expense', label: `Expenses & Bills (${tabCounts.expense})` },
                            { id: 'income', label: `Incomes & Salaries (${tabCounts.income})` },
                            { id: 'transfer', label: `Transfers & Savings (${tabCounts.transfer})` },
                            { id: 'action_required', label: `Action Required (${tabCounts.action_required})` },
                            { id: 'inactive', label: `Paused / Done (${tabCounts.inactive})` },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setSelectedTab(tab.id)}
                                className={`px-3 py-1.5 font-bold uppercase tracking-wider border transition-colors cursor-pointer shrink-0 ${
                                    selectedTab === tab.id
                                        ? 'border-slate-900 bg-slate-900 text-white'
                                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* DataView Component with Category Filter Action */}
                <DataView<RecurringItem>
                    data={filteredItems}
                    columns={columns}
                    cardRenderer={renderCard}
                    keyExtractor={(item) => item.id}
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search schedule name, category, or account..."
                    emptyMessage="No recurring schedules found matching your criteria."
                    defaultView="list"
                    headerActions={
                        <div className="flex items-center gap-2 font-mono text-xs">
                            <select
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                                className="h-9 border border-slate-300 bg-white text-xs px-2.5 focus:ring-slate-900 focus:border-slate-900 font-mono uppercase font-bold text-slate-900 outline-none cursor-pointer"
                                aria-label="Filter by Category"
                            >
                                <option value="all">All Categories</option>
                                <option value="">Uncategorized</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name} ({cat.type.toUpperCase()})
                                    </option>
                                ))}
                            </select>
                        </div>
                    }
                />
            </div>

            {/* Create / Edit Recurring Schedule Modal */}
            <Modal show={isModalOpen} onClose={() => setIsModalOpen(false)} maxWidth="3xl">
                <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white font-mono">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div>
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                                RECURRING SCHEDULE
                            </span>
                            <h2 className="font-serif text-2xl font-bold text-slate-900">
                                {editingItem ? 'Edit Recurring Schedule' : 'Add Recurring Schedule'}
                            </h2>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsModalOpen(false)}
                            aria-label="Close modal"
                            className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Segmented Type Switcher (only for create mode) */}
                    {!editingItem && (
                        <div>
                            <InputLabel value="Schedule Type" className="mb-1" />
                            <div className="grid grid-cols-3 border-2 border-slate-900 p-1 bg-slate-100 gap-1 font-mono text-xs font-bold uppercase">
                                <button
                                    type="button"
                                    onClick={() => form.setData('type', 'expense')}
                                    className={`py-2 text-center transition-colors cursor-pointer ${
                                        form.data.type === 'expense'
                                            ? 'bg-slate-900 text-white shadow-sm'
                                            : 'text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    Expense / Bill
                                </button>
                                <button
                                    type="button"
                                    onClick={() => form.setData('type', 'income')}
                                    className={`py-2 text-center transition-colors cursor-pointer ${
                                        form.data.type === 'income'
                                            ? 'bg-slate-900 text-white shadow-sm'
                                            : 'text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    Income / Retainer
                                </button>
                                <button
                                    type="button"
                                    onClick={() => form.setData('type', 'transfer')}
                                    className={`py-2 text-center transition-colors cursor-pointer ${
                                        form.data.type === 'transfer'
                                            ? 'bg-slate-900 text-white shadow-sm'
                                            : 'text-slate-700 hover:bg-slate-200'
                                    }`}
                                >
                                    Transfer / Standing Order
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {/* Amount */}
                        <div className="md:col-span-2">
                            <InputLabel
                                htmlFor="amount"
                                value={
                                    form.data.type === 'income'
                                        ? 'Recurring Inflow Amount (BDT)'
                                        : 'Recurring Flow Amount (BDT)'
                                }
                            />
                            <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                <span className="text-xl font-mono font-bold text-slate-500 mr-2">৳</span>
                                <input
                                    id="amount"
                                    type="number"
                                    step="0.01"
                                    className="w-full bg-transparent text-2xl font-mono font-bold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                    value={form.data.amount}
                                    onChange={(e) => form.setData('amount', e.target.value)}
                                    required
                                    placeholder="0.00"
                                />
                            </div>
                            <InputError message={form.errors.amount} className="mt-1.5" />
                        </div>

                        {/* Name */}
                        <div className="md:col-span-2">
                            <InputLabel
                                htmlFor="name"
                                value={
                                    form.data.type === 'expense'
                                        ? 'Expense / Bill Name'
                                        : form.data.type === 'income'
                                        ? 'Income Stream / Client Name'
                                        : 'Transfer Memo / Savings Goal'
                                }
                            />
                            <TextInput
                                id="name"
                                type="text"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                className="w-full mt-1 bg-background border-slate-300 text-xs font-mono font-semibold"
                                placeholder={
                                    form.data.type === 'expense'
                                        ? 'e.g. Netflix, House Rent, Fiber Internet'
                                        : form.data.type === 'income'
                                        ? 'e.g. Monthly Salary, Retainer, Rental Income'
                                        : 'e.g. Monthly DPS, Emergency Fund Top-up'
                                }
                                required
                            />
                            <InputError message={form.errors.name} className="mt-1.5" />
                        </div>

                        {/* Category (Hidden for transfers) */}
                        {form.data.type !== 'transfer' && (
                            <div>
                                <div className="flex items-center justify-between">
                                    <InputLabel
                                        htmlFor="category_id"
                                        value={
                                            form.data.type === 'expense'
                                                ? 'Expense Category'
                                                : 'Income Category'
                                        }
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setIsCategoryModalOpen(true)}
                                        className="text-[11px] font-mono font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer transition-colors"
                                    >
                                        <Plus className="h-3 w-3" />
                                        <span>New Category</span>
                                    </button>
                                </div>
                                <select
                                    id="category_id"
                                    value={form.data.category_id}
                                    onChange={(e) => form.setData('category_id', e.target.value)}
                                    className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
                                >
                                    <option value="">Uncategorized</option>
                                    {categories
                                        .filter((cat) =>
                                            form.data.type === 'income'
                                                ? cat.type === 'income'
                                                : cat.type !== 'income'
                                        )
                                        .map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                                {cat.name}
                                            </option>
                                        ))}
                                </select>
                                <InputError message={form.errors.category_id} className="mt-1.5" />
                            </div>
                        )}

                        {/* Frequency */}
                        <div>
                            <InputLabel htmlFor="frequency" value="Billing / Recurrence Cadence" />
                            <select
                                id="frequency"
                                value={form.data.frequency}
                                onChange={(e) => form.setData('frequency', e.target.value as any)}
                                className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
                            >
                                <option value="monthly">Monthly</option>
                                <option value="weekly">Weekly</option>
                                <option value="daily">Daily</option>
                                <option value="fortnightly">Fortnightly</option>
                                <option value="quarterly">Quarterly</option>
                                <option value="yearly">Yearly</option>
                            </select>
                            <InputError message={form.errors.frequency} className="mt-1.5" />
                        </div>

                        {/* Next Due Date */}
                        <div>
                            <InputLabel htmlFor="next_due_date" value="First / Next Due Date" />
                            <DatePicker
                                value={form.data.next_due_date}
                                onChange={(date) => form.setData('next_due_date', date)}
                                className="mt-1 block w-full bg-background"
                            />
                            <InputError message={form.errors.next_due_date} className="mt-1.5" />
                        </div>

                        {/* Account (Source or Deposit) */}
                        <div>
                            <InputLabel
                                htmlFor="account_id"
                                value={
                                    form.data.type === 'income'
                                        ? 'Deposit Destination Account'
                                        : form.data.type === 'transfer'
                                        ? 'From Account (Source)'
                                        : 'Payment Source Account'
                                }
                            />
                            <select
                                id="account_id"
                                value={form.data.account_id}
                                onChange={(e) => form.setData('account_id', e.target.value)}
                                className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
                            >
                                <option value="">-- Optional: Select Account --</option>
                                {accounts.map((acc) => (
                                    <option key={acc.id} value={acc.id}>
                                        {acc.name} ({acc.type.toUpperCase()})
                                    </option>
                                ))}
                            </select>
                            <InputError message={form.errors.account_id} className="mt-1.5" />
                        </div>

                        {/* To Account (only for transfers) */}
                        {form.data.type === 'transfer' && (
                            <div>
                                <InputLabel htmlFor="to_account_id" value="To Account (Destination)" />
                                <select
                                    id="to_account_id"
                                    value={form.data.to_account_id}
                                    onChange={(e) => form.setData('to_account_id', e.target.value)}
                                    className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
                                >
                                    <option value="">-- Select Destination Account --</option>
                                    {accounts
                                        .filter((acc) => acc.id !== form.data.account_id)
                                        .map((acc) => (
                                            <option key={acc.id} value={acc.id}>
                                                {acc.name} ({acc.type.toUpperCase()})
                                            </option>
                                        ))}
                                </select>
                                <InputError message={form.errors.to_account_id} className="mt-1.5" />
                            </div>
                        )}

                        {/* Lifecycle & End Conditions */}
                        <div>
                            <InputLabel htmlFor="total_cycles" value="Total Cycles / Installments (Optional)" />
                            <TextInput
                                id="total_cycles"
                                type="number"
                                min="1"
                                value={form.data.total_cycles}
                                onChange={(e) => form.setData('total_cycles', e.target.value)}
                                className="w-full mt-1 bg-background border-slate-300 text-xs font-mono font-semibold"
                                placeholder="Leave blank for ongoing / indefinite"
                            />
                            <span className="text-[10px] text-slate-500 mt-1 block">
                                e.g. 12 for a 1-year loan EMI or contract
                            </span>
                            <InputError message={form.errors.total_cycles} className="mt-1.5" />
                        </div>

                        <div>
                            <InputLabel htmlFor="end_date" value="Expiry / End Date (Optional)" />
                            <DatePicker
                                value={form.data.end_date}
                                onChange={(date) => form.setData('end_date', date)}
                                className="mt-1 block w-full bg-background"
                            />
                            <InputError message={form.errors.end_date} className="mt-1.5" />
                        </div>

                        {/* Description / Notes */}
                        <div className="md:col-span-2">
                            <InputLabel htmlFor="description" value="Description & Notes" />
                            <TextInput
                                id="description"
                                type="text"
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                className="w-full mt-1 bg-background border-slate-300 text-xs font-mono font-semibold"
                                placeholder="Contract terms, account reference, or renewal notes..."
                            />
                            <InputError message={form.errors.description} className="mt-1.5" />
                        </div>

                        {/* Auto-record checkbox */}
                        <div className="md:col-span-2 flex items-center gap-2 pt-2 border-t border-slate-100">
                            <input
                                type="checkbox"
                                id="auto_record"
                                checked={form.data.auto_record}
                                onChange={(e) => form.setData('auto_record', e.target.checked)}
                                className="border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                            />
                            <label htmlFor="auto_record" className="text-slate-700 text-xs cursor-pointer font-mono font-semibold">
                                {form.data.type === 'income'
                                    ? 'Auto-record credit transaction in ledger at 02:00 AM on due date'
                                    : form.data.type === 'transfer'
                                    ? 'Auto-record transfer between accounts at 02:00 AM on due date'
                                    : 'Auto-record debit expense in ledger at 02:00 AM on due date'}
                            </label>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200 font-mono text-xs">
                        <SecondaryButton type="button" onClick={() => setIsModalOpen(false)}>
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton disabled={form.processing}>
                            {editingItem ? 'Save Changes' : 'Create Schedule'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Settle Schedule Modal */}
            <Modal show={isSettleModalOpen} onClose={closeSettleModal} maxWidth="md">
                <form onSubmit={handleSettleSubmit} className="p-6 sm:p-8 space-y-6 bg-white font-mono">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div>
                            <span className="text-[10px] sm:text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                                SETTLE RECURRING SCHEDULE
                            </span>
                            <h3 className="font-serif text-2xl font-bold text-slate-900">Settle Commitment</h3>
                        </div>
                        <button
                            type="button"
                            onClick={closeSettleModal}
                            aria-label="Close modal"
                            className="p-1.5 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {settleItem && (
                        <div className="border-2 border-slate-900 bg-white p-4 space-y-3 font-mono text-xs">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                        SCHEDULE NAME
                                    </span>
                                    <p className="font-bold text-slate-900 text-sm">{settleItem.name}</p>
                                </div>
                                <div className="text-right">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                        AMOUNT
                                    </span>
                                    <span
                                        className={`font-bold text-base tabular-nums ${
                                            settleItem.type === 'income' ? 'text-emerald-600' : 'text-slate-900'
                                        }`}
                                    >
                                        {settleItem.type === 'income' ? '+' : '-'}
                                        {formatCurrency(settleItem.amount)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="space-y-4 text-xs font-mono">
                        <div>
                            <InputLabel htmlFor="settle_date" value="Settlement Date" />
                            <DatePicker
                                value={settleForm.data.settle_date}
                                onChange={(date) => settleForm.setData('settle_date', date)}
                                className="mt-1 block w-full bg-background"
                            />
                            <InputError message={settleForm.errors.settle_date} className="mt-1.5" />
                        </div>

                        <div>
                            <InputLabel
                                htmlFor="settle_account_id"
                                value={
                                    settleItem?.type === 'income'
                                        ? 'Deposit Destination Account'
                                        : settleItem?.type === 'transfer'
                                        ? 'From Account (Source)'
                                        : 'Payment Source Account'
                                }
                            />
                            <select
                                id="settle_account_id"
                                value={settleForm.data.account_id}
                                onChange={(e) => settleForm.setData('account_id', e.target.value)}
                                className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
                            >
                                <option value="">-- Select Account --</option>
                                {accounts.map((acc) => (
                                    <option key={acc.id} value={acc.id}>
                                        {acc.name} ({acc.type.toUpperCase()})
                                    </option>
                                ))}
                            </select>
                            <InputError message={settleForm.errors.account_id} className="mt-1.5" />
                        </div>

                        {settleItem?.type === 'transfer' && (
                            <div>
                                <InputLabel htmlFor="settle_to_account_id" value="To Account (Destination)" />
                                <select
                                    id="settle_to_account_id"
                                    value={settleForm.data.to_account_id}
                                    onChange={(e) => settleForm.setData('to_account_id', e.target.value)}
                                    className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
                                >
                                    <option value="">-- Select Destination Account --</option>
                                    {accounts
                                        .filter((acc) => acc.id !== settleForm.data.account_id)
                                        .map((acc) => (
                                            <option key={acc.id} value={acc.id}>
                                                {acc.name} ({acc.type.toUpperCase()})
                                            </option>
                                        ))}
                                </select>
                                <InputError message={settleForm.errors.to_account_id} className="mt-1.5" />
                            </div>
                        )}

                        <div className="flex items-center gap-2 pt-2">
                            <input
                                type="checkbox"
                                id="record_transaction"
                                checked={settleForm.data.record_transaction}
                                onChange={(e) => settleForm.setData('record_transaction', e.target.checked)}
                                className="border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                            />
                            <label htmlFor="record_transaction" className="text-slate-700 text-xs font-mono cursor-pointer">
                                Post transaction in ledger & adjust account balance
                            </label>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200 font-mono text-xs">
                        <SecondaryButton type="button" onClick={closeSettleModal}>
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton disabled={settleForm.processing}>
                            Confirm & Settle
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Category Creation Modal */}
            <CategoryModal
                isOpen={isCategoryModalOpen}
                onClose={() => setIsCategoryModalOpen(false)}
                customCategories={customCategories}
                defaultType={form.data.type === 'income' ? 'income' : 'expense'}
                restrictType={form.data.type === 'income' ? 'income' : 'expense'}
                onCategoryCreated={(categoryName) => {
                    const newCat = categories.find((c) => c.name === categoryName);
                    if (newCat) form.setData('category_id', newCat.id);
                }}
            />
        </AppLayout>
    );
}
