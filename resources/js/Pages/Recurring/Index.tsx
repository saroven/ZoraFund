import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    Plus,
    ArrowUpRight,
    ArrowDownLeft,
    RefreshCw,
    Edit2,
    Trash2,
    X,
    Tag,
    Zap,
    Check,
    Pause,
    Play,
    Clock,
    Flame,
    ChevronDown,
    ChevronUp,
    AlertTriangle
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import Checkbox from '@/Components/Checkbox';
import DataView, { Column } from '@/Components/DataView';
import DatePicker from '@/Components/DatePicker';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import CategoryModal from '@/Components/CategoryModal';
import SettleRecurringModal from '@/Components/SettleRecurringModal';
import SettlementHistoryModal from '@/Components/SettlementHistoryModal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import { formatDisplayDate } from '@/lib/formatters';
import { useCurrency } from '@/hooks/useCurrency';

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

export interface AuditSubscriptionItem {
    id: string;
    name: string;
    amount: number;
    frequency: string;
    monthly_amount: number;
    yearly_amount: number;
    next_due_date: string | null;
    last_paid_date: string | null;
    settlements_90d: number;
    paid_90d: number;
    account_name: string | null;
    category_name: string | null;
    stale: boolean;
    top_spend: boolean;
}

export interface RecurringAudit {
    subscription_count: number;
    monthly_burn: number;
    annual_burn: number;
    paid_last_90d: number;
    stale_count: number;
    subscriptions: AuditSubscriptionItem[];
}

interface Props {
    recurringTransactions: RecurringItem[];
    summary: Summary;
    audit?: RecurringAudit;
    accounts: Account[];
    categories: Category[];
    customCategories?: Category[];
}

export default function Index({
    recurringTransactions = [],
    summary,
    audit,
    accounts = [],
    categories = [],
    customCategories: propCustomCategories,
}: Props) {
    const { currency, symbol, format } = useCurrency();
    const pageProps = usePage().props as any;
    const { url } = usePage();
    const customCategories: Category[] = propCustomCategories || pageProps.customCategories || [];

    const subscription = pageProps.subscription;
    const maxRecurring = subscription?.entitlements?.max_recurring ?? 5;
    const activeSchedulesCount = summary?.active_count ?? recurringTransactions.filter((r) => r.status === 'active').length;
    const isLimitReached = maxRecurring !== -1 && activeSchedulesCount >= maxRecurring;

    const [search, setSearch] = useState(() =>
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('search') || '' : ''
    );

    useEffect(() => {
        try {
            const param = new URL(url as string, window.location.origin).searchParams.get('search') || '';
            setSearch(param);
        } catch {
            /* keep */
        }
    }, [url]);

    const [selectedTab, setSelectedTab] = useState<string>('all');
    const [selectedAccount, setSelectedAccount] = useState<string>('all');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [editingItem, setEditingItem] = useState<RecurringItem | null>(null);

    // Settle Modal State
    const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
    const [settleItem, setSettleItem] = useState<RecurringItem | null>(null);

    // History Modal State
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [historyItem, setHistoryItem] = useState<RecurringItem | null>(null);

    // Audit State
    const [isAuditExpanded, setIsAuditExpanded] = useState(false);
    const [auditSubFilter, setAuditSubFilter] = useState<'all' | 'top_spend' | 'stale'>('all');

    const staleSubIds = useMemo(
        () => new Set(audit?.subscriptions?.filter((s) => s.stale).map((s) => s.id) ?? []),
        [audit]
    );

    const [isPausingStale, setIsPausingStale] = useState(false);
    const [confirmAction, setConfirmAction] = useState<{
        title: string;
        message: string;
        confirmLabel: string;
        tone: 'danger' | 'primary';
        onConfirm: () => void;
    } | null>(null);

    const handlePauseAllStale = () => {
        if (!audit?.stale_count) return;
        setConfirmAction({
            title: 'Pause Dormant Subscriptions',
            message: `Are you sure you want to pause all ${audit.stale_count} dormant/stale subscription(s)? You can reactivate them at any time.`,
            confirmLabel: 'Pause All',
            tone: 'primary',
            onConfirm: () => {
                setIsPausingStale(true);
                router.post(
                    route('recurring.audit.pause-stale'),
                    {},
                    {
                        preserveScroll: true,
                        onFinish: () => setIsPausingStale(false),
                    }
                );
            },
        });
    };

    const openHistoryModal = (item: RecurringItem) => {
        setHistoryItem(item);
        setIsHistoryModalOpen(true);
    };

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



    const openCreateModal = (initialType: 'expense' | 'income' | 'transfer' = 'expense') => {
        setEditingItem(null);
        form.reset();
        form.clearErrors();
        const sourceAcc = accounts.length > 0 ? accounts[0].id : '';
        const destAcc = accounts.length > 1 ? accounts[1].id : '';
        form.setData({
            type: initialType,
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
            account_id: sourceAcc,
            to_account_id: initialType === 'transfer' ? destAcc : '',
        });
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

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingItem(null);
        form.reset();
        form.clearErrors();
    };

    const handleTypeChange = (newType: 'expense' | 'income' | 'transfer') => {
        form.setData((prev) => {
            const updated = { ...prev, type: newType };
            if (newType === 'transfer') {
                updated.category_id = '';
                if (!updated.to_account_id || updated.to_account_id === updated.account_id) {
                    const destination = accounts.find((a) => a.id !== updated.account_id);
                    if (destination) updated.to_account_id = destination.id;
                }
            } else {
                updated.to_account_id = '';
            }
            return updated;
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingItem) {
            form.put(route('recurring.update', editingItem.id), {
                onSuccess: () => closeModal(),
            });
        } else {
            form.post(route('recurring.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const handleDelete = (item: RecurringItem) => {
        setConfirmAction({
            title: 'Delete Recurring Schedule',
            message: 'Are you sure you want to delete this recurring schedule?',
            confirmLabel: 'Delete Schedule',
            tone: 'danger',
            onConfirm: () => router.delete(route('recurring.destroy', item.id)),
        });
    };

    const openSettleModal = (item: RecurringItem) => {
        setSettleItem(item);
        setIsSettleModalOpen(true);
    };

    const closeSettleModal = () => {
        setIsSettleModalOpen(false);
        setSettleItem(null);
    };

    const handleToggleStatus = (item: RecurringItem) => {
        router.patch(route('recurring.toggle-status', item.id));
    };

    const frequencyLabels: Record<string, string> = {
        daily: 'Daily',
        weekly: 'Weekly',
        fortnightly: 'Fortnightly',
        monthly: 'Monthly',
        quarterly: 'Quarterly',
        yearly: 'Yearly',
    };

    const matchCategoryType = (categoryType: string, recurringType: string) => {
        if (recurringType === 'income') {
            return categoryType === 'income' || categoryType === 'credit';
        }
        if (recurringType === 'expense') {
            return categoryType === 'expense' || categoryType === 'debit';
        }
        return true;
    };

    // Filter items
    const filteredItems = useMemo(() => {
        return recurringTransactions.filter((item) => {
            const matchesSearch =
                item.name.toLowerCase().includes(search.toLowerCase()) ||
                (item.description && item.description.toLowerCase().includes(search.toLowerCase())) ||
                (item.account && item.account.name.toLowerCase().includes(search.toLowerCase())) ||
                (item.to_account && item.to_account.name.toLowerCase().includes(search.toLowerCase())) ||
                (item.category && item.category.name.toLowerCase().includes(search.toLowerCase()));

            const matchesAccount =
                selectedAccount === 'all' ||
                item.account_id === selectedAccount ||
                item.to_account_id === selectedAccount;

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
            } else if (selectedTab === 'stale') {
                matchesTab = staleSubIds.has(item.id);
            } else if (selectedTab === 'inactive') {
                matchesTab = item.status === 'paused' || item.status === 'completed' || item.status === 'cancelled';
            }

            return matchesSearch && matchesAccount && matchesCategory && matchesTab;
        });
    }, [recurringTransactions, search, selectedAccount, selectedCategory, selectedTab, staleSubIds]);

    // Columns Definition
    const columns: Column<RecurringItem>[] = [
        {
            key: 'name',
            header: 'Recurring Schedule',
            render: (item) => (
                <div className="flex items-center gap-3">
                    <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center shrink-0">
                        {item.type === 'income' ? (
                            <ArrowDownLeft className="h-4 w-4 text-emerald-800" />
                        ) : item.type === 'transfer' ? (
                            <RefreshCw className="h-4 w-4 text-slate-900" />
                        ) : (
                            <ArrowUpRight className="h-4 w-4 text-slate-900" />
                        )}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-slate-900">
                                {item.type === 'transfer' ? (
                                    `Transfer to ${item.to_account?.name || 'External Account'}`
                                ) : (
                                    item.name
                                )}
                            </p>
                            <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-slate-300 text-slate-800 bg-slate-100 shrink-0">
                                {frequencyLabels[item.frequency] || item.frequency}
                            </span>
                            {item.auto_record && (
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-slate-900 bg-slate-900 text-white shrink-0 inline-flex items-center gap-0.5">
                                    <Zap className="h-2.5 w-2.5" />
                                    <span>AUTO</span>
                                </span>
                            )}
                        </div>
                        {item.description && (
                            <p className="text-[10px] font-mono text-slate-500 mt-0.5">{item.description}</p>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: 'category',
            header: 'Category',
            render: (item) => (
                <span className="text-[11px] font-mono font-bold border border-slate-300 px-2 py-0.5 bg-background">
                    {item.category?.name || (item.type === 'transfer' ? 'Transfer' : 'General')}
                </span>
            ),
        },
        {
            key: 'account',
            header: 'Account Routing',
            render: (item) => (
                <span className="text-xs font-mono font-semibold text-slate-900">
                    {item.type === 'transfer'
                        ? `${item.account?.name || 'Source'} → ${item.to_account?.name || 'Destination'}`
                        : item.account?.name || '—'}
                </span>
            ),
        },
        {
            key: 'next_due',
            header: 'Next Due',
            render: (item) => (
                <div className="flex items-center gap-1.5 font-mono">
                    <span className="text-xs text-slate-500">
                        {formatDisplayDate(item.next_due_date)}
                    </span>
                    {item.status === 'completed' ? (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 border border-slate-300 text-slate-600 bg-slate-100">
                            Completed
                        </span>
                    ) : item.status === 'paused' ? (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 border border-amber-300 text-amber-900 bg-amber-50">
                            Paused
                        </span>
                    ) : item.is_overdue ? (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 border border-rose-300 text-rose-900 bg-rose-50">
                            Overdue
                        </span>
                    ) : item.is_due_soon ? (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 border border-amber-300 text-amber-900 bg-amber-50">
                            Due Soon
                        </span>
                    ) : null}
                </div>
            ),
        },
        {
            key: 'amount',
            header: 'Amount',
            align: 'right',
            render: (item) => (
                <div className="space-y-0.5">
                    <span
                        className={`text-xs font-mono font-bold tabular-nums block ${
                            item.type === 'income' ? 'text-emerald-800' : 'text-slate-900'
                        }`}
                    >
                        {item.type === 'income' ? '+' : '-'}
                        {format(item.amount)}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 block">
                        /{item.frequency}
                    </span>
                </div>
            ),
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (item) => (
                <div className="flex items-center justify-end gap-1">
                    {item.status === 'active' && (
                        <button
                            type="button"
                            onClick={() => openSettleModal(item)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                            title="Settle Commitment"
                            aria-label={`Settle ${item.name}`}
                        >
                            <Check className="h-3.5 w-3.5" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => openHistoryModal(item)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Settlement History"
                        aria-label={`Settlement history for ${item.name}`}
                    >
                        <Clock className="h-3.5 w-3.5" />
                    </button>
                    {item.status !== 'completed' && item.status !== 'cancelled' && (
                        <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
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
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Edit Schedule"
                        aria-label={`Edit schedule ${item.name}`}
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                        title="Delete Schedule"
                        aria-label={`Delete schedule ${item.name}`}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            ),
        },
    ];

    // Card Renderer for Grid Mode
    const renderCard = (item: RecurringItem) => (
        <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-5 space-y-4 flex flex-col justify-between h-full font-sans">
            <div className="space-y-3">
                <div className="flex items-start justify-between border-b border-slate-200 pb-3 gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 border border-slate-300 bg-background flex items-center justify-center shrink-0">
                            {item.type === 'income' ? (
                                <ArrowDownLeft className="h-4 w-4 text-emerald-800" />
                            ) : item.type === 'transfer' ? (
                                <RefreshCw className="h-4 w-4 text-slate-900" />
                            ) : (
                                <ArrowUpRight className="h-4 w-4 text-slate-900" />
                            )}
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="text-xs font-bold text-slate-900 truncate">
                                    {item.type === 'transfer'
                                        ? `Transfer to ${item.to_account?.name || 'External Account'}`
                                        : item.name}
                                </p>
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-slate-300 text-slate-800 bg-slate-100 shrink-0">
                                    {frequencyLabels[item.frequency] || item.frequency}
                                </span>
                                {item.status === 'paused' && (
                                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-amber-300 bg-amber-50 text-amber-800 shrink-0">
                                        PAUSED
                                    </span>
                                )}
                                {item.auto_record && (
                                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-slate-900 bg-slate-900 text-white shrink-0 inline-flex items-center gap-0.5">
                                        <Zap className="h-2.5 w-2.5" />
                                        <span>AUTO</span>
                                    </span>
                                )}
                            </div>
                            <p className="text-[10px] font-mono text-slate-500 mt-0.5 truncate">
                                {item.type === 'transfer'
                                    ? `${item.account?.name || 'Source'} → ${item.to_account?.name || 'Destination'}`
                                    : item.account?.name || 'Unlinked Account'}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                        <button
                            type="button"
                            onClick={() => openHistoryModal(item)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                            title="Settlement History Audit"
                            aria-label={`Settlement history for ${item.name}`}
                        >
                            <Clock className="h-3.5 w-3.5" />
                        </button>
                        {item.status !== 'completed' && item.status !== 'cancelled' && (
                            <button
                                type="button"
                                onClick={() => handleToggleStatus(item)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                title={item.status === 'active' ? 'Pause Schedule' : 'Resume Schedule'}
                                aria-label={item.status === 'active' ? `Pause ${item.name}` : `Resume ${item.name}`}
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
                            className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                            title="Edit Schedule"
                            aria-label={`Edit ${item.name}`}
                        >
                            <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                            title="Delete Schedule"
                            aria-label={`Delete ${item.name}`}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>

                <div className="flex items-center justify-between font-mono text-xs pt-1">
                    <span className="text-slate-500">
                        Next: {formatDisplayDate(item.next_due_date)}
                    </span>
                    <span
                        className={`text-sm font-bold tabular-nums ${
                            item.type === 'income' ? 'text-emerald-800' : 'text-slate-900'
                        }`}
                    >
                        {item.type === 'income' ? '+' : '-'}
                        {format(item.amount)}
                    </span>
                </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2 font-mono text-xs">
                <span className="text-[10px] font-mono font-bold border border-slate-300 px-2 py-0.5 bg-background text-slate-700 uppercase truncate max-w-[140px]">
                    {item.category?.name || (item.type === 'transfer' ? 'Transfer' : 'General')}
                </span>

                {item.status === 'active' ? (
                    <button
                        type="button"
                        onClick={() => openSettleModal(item)}
                        className="px-3 py-1 bg-slate-900 text-white font-mono text-xs font-bold uppercase hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center gap-1 shrink-0"
                    >
                        <Check className="h-3.5 w-3.5" />
                        <span>Settle</span>
                    </button>
                ) : item.status === 'paused' ? (
                    <button
                        type="button"
                        onClick={() => handleToggleStatus(item)}
                        className="px-3 py-1 bg-white text-slate-900 border border-slate-900 hover:bg-slate-900 hover:text-white font-mono text-xs font-bold uppercase transition-colors cursor-pointer inline-flex items-center gap-1 shrink-0"
                        title="Resume Schedule"
                        aria-label={`Resume ${item.name}`}
                    >
                        <Play className="h-3.5 w-3.5" />
                        <span>Resume</span>
                    </button>
                ) : (
                    <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">
                        {item.status}
                    </span>
                )}
            </div>
        </div>
    );

    return (
        <AppLayout header="Recurring Stream">
            <Head title="Recurring Stream" />

            <div className="space-y-6">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                            SCHEDULED CASHFLOW
                        </span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
                            Recurring Stream
                        </h2>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs w-full sm:w-auto">
                        <PrimaryButton
                            onClick={() => openCreateModal('expense')}
                            className="flex-1 sm:flex-none justify-center gap-1.5"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Record Recurring</span>
                        </PrimaryButton>
                        <button
                            type="button"
                            onClick={() => setIsCategoryModalOpen(true)}
                            className="px-3 py-2.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-bold uppercase transition-colors inline-flex items-center justify-center cursor-pointer"
                            title="Manage Categories"
                        >
                            <Tag className="h-4 w-4 text-slate-700" />
                            <span className="hidden sm:inline ml-1.5">+ Category</span>
                        </button>
                    </div>
                </div>

                {isLimitReached && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 font-semibold uppercase tracking-wider text-[10px]">
                                Limit Reached
                            </span>
                            <span className="text-slate-800 font-medium">
                                You have used {activeSchedulesCount} of {maxRecurring} allowed active recurring schedules on your current {subscription?.plan_name || 'Free'} plan.
                            </span>
                        </div>
                        <span className="text-slate-600 text-[11px]">
                            Upgrade to Pro for unlimited recurring commitments.
                        </span>
                    </div>
                )}

                {/* Top 4-KPI Cashflow Grid matching Transaction Stream */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Total Cash Inflow
                        </span>
                        <p className="text-xl sm:text-3xl font-bold text-emerald-700 tabular-nums truncate">
                            +{format(summary?.monthly_inflow || 0)}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            Monthly Active Inflow
                        </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Total Cash Outflow
                        </span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            -{format(summary?.monthly_outflow || 0)}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            Monthly Outflow Commitments
                        </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Net Cashflow
                        </span>
                        <p
                            className={`text-xl sm:text-3xl font-bold tabular-nums truncate ${
                                (summary?.net_monthly || 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'
                            }`}
                        >
                            {(summary?.net_monthly || 0) >= 0 ? '+' : ''}
                            {format(summary?.net_monthly || 0)}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            Net Monthly Position
                        </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Active Schedules
                        </span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {summary?.active_count ?? 0}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            {summary?.overdue_count ?? 0} Overdue • {summary?.due_soon_count ?? 0} Due Soon
                        </span>
                    </div>
                </div>

                {/* Subscription Audit & Annual Burn Section */}
                {audit && (
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white font-sans">
                        <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                                    <Flame className="h-5 w-5" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h3 className="font-mono text-sm sm:text-base font-bold uppercase tracking-wider text-slate-900">
                                            Subscription Audit & Annual Burn
                                        </h3>
                                        <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-300">
                                            {audit.subscription_count} Active Expenses
                                        </span>
                                        {audit.stale_count > 0 && (
                                            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 bg-amber-100 text-amber-900 border border-amber-400 inline-flex items-center gap-1">
                                                <AlertTriangle className="h-3 w-3 text-amber-700" />
                                                <span>{audit.stale_count} Stale (No 90d Pay)</span>
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 font-mono mt-0.5">
                                        Projected annual expense burn across all active subscription rules
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                {audit.stale_count > 0 && (
                                    <button
                                        type="button"
                                        disabled={isPausingStale}
                                        onClick={handlePauseAllStale}
                                        className="px-2.5 py-2 border-2 border-amber-500 bg-amber-50 hover:bg-amber-100 text-amber-900 font-mono text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                        title="Pause all dormant subscriptions"
                                    >
                                        <Pause className="h-3.5 w-3.5 text-amber-700" />
                                        <span>{isPausingStale ? 'Pausing...' : `Pause Stale (${audit.stale_count})`}</span>
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setIsAuditExpanded(!isAuditExpanded)}
                                    className="px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
                                >
                                    <span>{isAuditExpanded ? 'Hide Audit Details' : 'View Audit Details'}</span>
                                    {isAuditExpanded ? (
                                        <ChevronUp className="h-4 w-4" />
                                    ) : (
                                        <ChevronDown className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Top-line Audit Metrics */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-slate-50/50">
                            <div className="p-4 space-y-1">
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500 block">
                                    EST. ANNUAL BURN
                                </span>
                                <p className="font-mono text-xl sm:text-2xl font-bold text-rose-700 tabular-nums">
                                    {format(audit.annual_burn)}
                                    <span className="text-xs font-normal text-slate-500 ml-1">/yr</span>
                                </p>
                                <span className="text-[10px] font-mono text-slate-500 block">
                                    12-month expense liability
                                </span>
                            </div>
                            <div className="p-4 space-y-1">
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500 block">
                                    MONTHLY BURN
                                </span>
                                <p className="font-mono text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
                                    {format(audit.monthly_burn)}
                                    <span className="text-xs font-normal text-slate-500 ml-1">/mo</span>
                                </p>
                                <span className="text-[10px] font-mono text-slate-500 block">
                                    Aggregated 30-day run rate
                                </span>
                            </div>
                            <div className="p-4 space-y-1">
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500 block">
                                    PAID (LAST 90 DAYS)
                                </span>
                                <p className="font-mono text-xl sm:text-2xl font-bold text-emerald-800 tabular-nums">
                                    {format(audit.paid_last_90d)}
                                </p>
                                <span className="text-[10px] font-mono text-slate-500 block">
                                    Actual realized settlements
                                </span>
                            </div>
                            <div className="p-4 space-y-1">
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-500 block">
                                    LARGEST COMMITMENT
                                </span>
                                <p className="font-mono text-base sm:text-lg font-bold text-slate-900 truncate">
                                    {audit.subscriptions[0]?.name || 'None'}
                                </p>
                                <span className="text-[10px] font-mono text-slate-500 block">
                                    {audit.subscriptions[0]
                                        ? `${format(audit.subscriptions[0].yearly_amount)}/yr`
                                        : 'No active expenses'}
                                </span>
                            </div>
                        </div>

                        {/* Expandable Drilldown */}
                        {isAuditExpanded && (
                            <div className="p-4 sm:p-5 border-t border-slate-200 space-y-4">
                                {audit.stale_count > 0 && (
                                    <div className="p-3.5 bg-amber-50 border border-amber-300 flex items-start justify-between gap-3 text-xs font-mono">
                                        <div className="flex items-start gap-2.5">
                                            <AlertTriangle className="h-4 w-4 text-amber-700 mt-0.5 shrink-0" />
                                            <div>
                                                <p className="font-bold text-amber-950 uppercase tracking-wide">
                                                    Dormant Subscription Warning
                                                </p>
                                                <p className="text-amber-900 mt-0.5">
                                                    {audit.stale_count} active rule(s) have recorded zero settlement transactions over the last 90 days. Review these schedules to pause or cancel unused services.
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setAuditSubFilter('stale');
                                                }}
                                                className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-900 font-bold uppercase text-[10px] border border-slate-300 transition-colors cursor-pointer"
                                            >
                                                View Stale
                                            </button>
                                            <button
                                                type="button"
                                                disabled={isPausingStale}
                                                onClick={handlePauseAllStale}
                                                className="px-2.5 py-1 bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold uppercase text-[10px] border border-amber-400 transition-colors cursor-pointer inline-flex items-center gap-1 disabled:opacity-50"
                                            >
                                                <Pause className="h-3 w-3 text-amber-900" />
                                                <span>{isPausingStale ? 'Pausing...' : `Pause All Stale (${audit.stale_count})`}</span>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div className="flex items-center justify-between flex-wrap gap-2 border-b border-slate-200 pb-3">
                                    <div className="flex items-center gap-1.5 font-mono text-xs">
                                        <button
                                            type="button"
                                            onClick={() => setAuditSubFilter('all')}
                                            className={`px-2.5 py-1 font-bold uppercase text-[11px] border transition-colors cursor-pointer ${
                                                auditSubFilter === 'all'
                                                    ? 'bg-slate-900 text-white border-slate-900'
                                                    : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                                            }`}
                                        >
                                            All Subscriptions ({audit.subscriptions.length})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setAuditSubFilter('top_spend')}
                                            className={`px-2.5 py-1 font-bold uppercase text-[11px] border transition-colors cursor-pointer ${
                                                auditSubFilter === 'top_spend'
                                                    ? 'bg-slate-900 text-white border-slate-900'
                                                    : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                                            }`}
                                        >
                                            Top Spend ({audit.subscriptions.filter((s) => s.top_spend).length})
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setAuditSubFilter('stale')}
                                            className={`px-2.5 py-1 font-bold uppercase text-[11px] border transition-colors cursor-pointer ${
                                                auditSubFilter === 'stale'
                                                    ? 'bg-slate-900 text-white border-slate-900'
                                                    : 'bg-white text-slate-600 border-slate-300 hover:border-slate-400'
                                            }`}
                                        >
                                            Stale ({audit.stale_count})
                                        </button>
                                    </div>
                                    <span className="text-[11px] font-mono text-slate-500">
                                        Sorted by highest annual burn
                                    </span>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left font-mono text-xs">
                                        <thead>
                                            <tr className="border-b border-slate-200 text-slate-500 text-[10px] uppercase tracking-wider bg-slate-50">
                                                <th className="py-2.5 px-3">Subscription</th>
                                                <th className="py-2.5 px-3">Billing Cycle</th>
                                                <th className="py-2.5 px-3 text-right">Monthly Burn</th>
                                                <th className="py-2.5 px-3 text-right">Annual Burn</th>
                                                <th className="py-2.5 px-3 text-right">Paid (90d)</th>
                                                <th className="py-2.5 px-3 text-center">Status</th>
                                                <th className="py-2.5 px-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {audit.subscriptions
                                                .filter((sub) => {
                                                    if (auditSubFilter === 'top_spend') return sub.top_spend;
                                                    if (auditSubFilter === 'stale') return sub.stale;
                                                    return true;
                                                })
                                                .map((sub) => {
                                                    const rawItem = recurringTransactions.find((r) => r.id === sub.id);
                                                    return (
                                                        <tr key={sub.id} className="hover:bg-slate-50/80 transition-colors">
                                                            <td className="py-2.5 px-3 font-sans">
                                                                <div className="font-bold text-slate-900">{sub.name}</div>
                                                                <div className="text-[10px] font-mono text-slate-500">
                                                                    {sub.category_name || 'Uncategorized'} • {sub.account_name || 'No account'}
                                                                </div>
                                                            </td>
                                                            <td className="py-2.5 px-3 uppercase text-[11px]">
                                                                {format(sub.amount)} / {sub.frequency}
                                                            </td>
                                                            <td className="py-2.5 px-3 text-right font-bold text-slate-900 tabular-nums">
                                                                {format(sub.monthly_amount)}
                                                            </td>
                                                            <td className="py-2.5 px-3 text-right font-bold text-rose-700 tabular-nums">
                                                                {format(sub.yearly_amount)}
                                                            </td>
                                                            <td className="py-2.5 px-3 text-right tabular-nums">
                                                                <div className="font-bold text-slate-800">{format(sub.paid_90d)}</div>
                                                                <div className="text-[10px] text-slate-400">{sub.settlements_90d} settlements</div>
                                                            </td>
                                                            <td className="py-2.5 px-3 text-center">
                                                                <div className="flex items-center justify-center gap-1 flex-wrap">
                                                                    {sub.top_spend && (
                                                                        <span className="px-1.5 py-0.5 bg-slate-900 text-amber-400 font-bold uppercase text-[9px] tracking-wider">
                                                                            TOP SPEND
                                                                        </span>
                                                                    )}
                                                                    {sub.stale ? (
                                                                        <span className="px-1.5 py-0.5 bg-amber-100 text-amber-900 border border-amber-300 font-bold uppercase text-[9px] tracking-wider">
                                                                            STALE 90D
                                                                        </span>
                                                                    ) : (
                                                                        <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold uppercase text-[9px] tracking-wider">
                                                                            ACTIVE
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </td>
                                                            <td className="py-2.5 px-3 text-right">
                                                                <div className="flex items-center justify-end gap-1.5">
                                                                    {rawItem && (
                                                                        <>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => openSettleModal(rawItem)}
                                                                                className="px-2 py-1 bg-white border border-slate-300 hover:border-slate-900 text-slate-800 text-[10px] font-bold uppercase transition-colors cursor-pointer"
                                                                                title="Settle Bill"
                                                                            >
                                                                                Settle
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => openHistoryModal(rawItem)}
                                                                                className="p-1 border border-slate-200 hover:border-slate-900 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                                                                                title="Settlement History"
                                                                            >
                                                                                <Clock className="h-3 w-3" />
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => openEditModal(rawItem)}
                                                                                className="p-1 border border-slate-200 hover:border-slate-900 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                                                                                title="Edit Rule"
                                                                            >
                                                                                <Edit2 className="h-3 w-3" />
                                                                            </button>
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Detached Status / Type Filter Tabs Bar matching Transaction Stream */}
                <div className="border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs scrollbar-none flex-nowrap">
                        {[
                            { key: 'all', label: `All (${summary?.total_count ?? recurringTransactions.length})` },
                            { key: 'expense', label: `Expenses (${summary?.expense_count ?? 0})` },
                            { key: 'income', label: `Income (${summary?.income_count ?? 0})` },
                            { key: 'transfer', label: `Transfers (${summary?.transfer_count ?? 0})` },
                            {
                                key: 'action_required',
                                label: `Action Required (${(summary?.overdue_count ?? 0) + (summary?.due_soon_count ?? 0)})`,
                            },
                            {
                                key: 'stale',
                                label: `Stale Subscriptions (${audit?.stale_count ?? 0})`,
                            },
                            {
                                key: 'inactive',
                                label: `Paused / Done (${(summary?.paused_count ?? 0) + (summary?.completed_count ?? 0)})`,
                            },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setSelectedTab(tab.key)}
                                aria-pressed={selectedTab === tab.key}
                                className={`px-3 py-1.5 font-bold uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    selectedTab === tab.key
                                        ? 'border-slate-900 bg-slate-900 text-white'
                                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* DataView Table & Grid Component */}
                <DataView<RecurringItem>
                    data={filteredItems}
                    columns={columns}
                    cardRenderer={renderCard}
                    keyExtractor={(item) => item.id}
                    subtitle="SCHEDULED ENTRIES"
                    title="Recurring Schedule Records"
                    searchable={true}
                    searchValue={search}
                    onSearchChange={setSearch}
                    searchPlaceholder="Search schedule, category, account..."
                    emptyMessage="No recurring schedules found matching your criteria."
                    defaultView="list"
                    headerActions={
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                            <select
                                className="form-select-sm"
                                value={selectedAccount}
                                onChange={(e) => setSelectedAccount(e.target.value)}
                            >
                                <option value="all">All Accounts</option>
                                {accounts.map((acc) => (
                                    <option key={acc.id} value={acc.id}>
                                        {acc.name}
                                    </option>
                                ))}
                            </select>

                            <select
                                className="form-select-sm"
                                value={selectedCategory}
                                onChange={(e) => setSelectedCategory(e.target.value)}
                            >
                                <option value="all">All Categories</option>
                                <option value="">Uncategorized</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name} ({cat.type.toUpperCase()})
                                    </option>
                                ))}
                            </select>

                            {(selectedAccount !== 'all' ||
                                selectedCategory !== 'all' ||
                                selectedTab !== 'all' ||
                                search) && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedAccount('all');
                                        setSelectedCategory('all');
                                        setSelectedTab('all');
                                        setSearch('');
                                    }}
                                    className="h-9 px-2 border border-slate-300 bg-white hover:border-slate-900 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
                                    title="Clear All Filters"
                                    aria-label="Clear All Filters"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            )}
                        </div>
                    }
                />

                {/* Create / Edit Recurring Schedule Modal matching Transaction Stream */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                                    SCHEDULED ENTRY
                                </span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">
                                    {editingItem ? 'Edit Recurring Schedule' : 'Record Recurring Schedule'}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                                aria-label="Close modal"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Type Switcher Tabs matching Transaction Stream */}
                        <div className="flex border border-slate-900 text-xs font-mono">
                            <button
                                type="button"
                                onClick={() => handleTypeChange('expense')}
                                aria-pressed={form.data.type === 'expense'}
                                className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                                    form.data.type === 'expense'
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Expense
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTypeChange('income')}
                                aria-pressed={form.data.type === 'income'}
                                className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                                    form.data.type === 'income'
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Income
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTypeChange('transfer')}
                                aria-pressed={form.data.type === 'transfer'}
                                className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                                    form.data.type === 'transfer'
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Transfer
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Amount (${currency}) */}
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="amount" value={`Amount (${currency})`} />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">{symbol}</span>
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

                            {/* Account Routing Row matching Transaction Stream */}
                            {form.data.type === 'transfer' ? (
                                <>
                                    <div>
                                        <InputLabel htmlFor="account_id" value="From Account (Source)" />
                                        <select
                                            id="account_id"
                                            className="form-select"
                                            value={form.data.account_id}
                                            onChange={(e) => {
                                                const newFrom = e.target.value;
                                                form.setData((prev) => ({
                                                    ...prev,
                                                    account_id: newFrom,
                                                    to_account_id:
                                                        prev.to_account_id === newFrom
                                                            ? accounts.find((a) => a.id !== newFrom)?.id || ''
                                                            : prev.to_account_id,
                                                }));
                                            }}
                                            required
                                        >
                                            <option value="">Select Source Account</option>
                                            {accounts.map((acc) => (
                                                <option key={acc.id} value={acc.id}>
                                                    {acc.name} ({acc.type})
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={form.errors.account_id} className="mt-1.5" />
                                    </div>

                                    <div>
                                        <InputLabel htmlFor="to_account_id" value="To Account (Destination)" />
                                        <select
                                            id="to_account_id"
                                            className="form-select"
                                            value={form.data.to_account_id}
                                            onChange={(e) => form.setData('to_account_id', e.target.value)}
                                            required
                                        >
                                            <option value="">Select Destination Account</option>
                                            {accounts
                                                .filter((acc) => acc.id !== form.data.account_id)
                                                .map((acc) => (
                                                    <option key={acc.id} value={acc.id}>
                                                        {acc.name} ({acc.type})
                                                    </option>
                                                ))}
                                        </select>
                                        <InputError message={form.errors.to_account_id} className="mt-1.5" />
                                    </div>

                                    <div>
                                        <InputLabel htmlFor="name" value="Transfer Memo / Name" />
                                        <TextInput
                                            id="name"
                                            type="text"
                                            className="w-full mt-1"
                                            value={form.data.name}
                                            onChange={(e) => form.setData('name', e.target.value)}
                                            placeholder="e.g. Monthly Savings, DPS Allocation"
                                            required
                                        />
                                        <InputError message={form.errors.name} className="mt-1.5" />
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between">
                                            <InputLabel
                                                htmlFor="category_id"
                                                value="Transfer Category (Optional)"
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
                                            className="form-select"
                                            value={form.data.category_id}
                                            onChange={(e) => form.setData('category_id', e.target.value)}
                                        >
                                            <option value="">Select Transfer Category</option>
                                            {categories
                                                .filter((c) => matchCategoryType(c.type, 'transfer'))
                                                .map((cat) => (
                                                    <option key={cat.id} value={cat.id}>
                                                        {cat.name}
                                                    </option>
                                                ))}
                                        </select>
                                        <InputError message={form.errors.category_id} className="mt-1.5" />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <InputLabel
                                            htmlFor="account_id"
                                            value={
                                                form.data.type === 'income'
                                                    ? 'Deposit To Account'
                                                    : 'Payment Source Account'
                                            }
                                        />
                                        <select
                                            id="account_id"
                                            className="form-select"
                                            value={form.data.account_id}
                                            onChange={(e) => form.setData('account_id', e.target.value)}
                                        >
                                            <option value="">Select Account</option>
                                            {accounts.map((acc) => (
                                                <option key={acc.id} value={acc.id}>
                                                    {acc.name} ({acc.type})
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={form.errors.account_id} className="mt-1.5" />
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between">
                                            <InputLabel
                                                htmlFor="category_id"
                                                value={
                                                    form.data.type === 'income'
                                                        ? 'Income Category'
                                                        : 'Expense Category'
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
                                            className="form-select"
                                            value={form.data.category_id}
                                            onChange={(e) => form.setData('category_id', e.target.value)}
                                        >
                                            <option value="">Select Category</option>
                                            {categories
                                                .filter((c) => matchCategoryType(c.type, form.data.type))
                                                .map((cat) => (
                                                    <option key={cat.id} value={cat.id}>
                                                        {cat.name}
                                                    </option>
                                                ))}
                                        </select>
                                        <InputError message={form.errors.category_id} className="mt-1.5" />
                                    </div>

                                    <div>
                                        <InputLabel
                                            htmlFor="name"
                                            value={
                                                form.data.type === 'expense'
                                                    ? 'Expense / Bill Name'
                                                    : 'Payer / Source Entity'
                                            }
                                        />
                                        <TextInput
                                            id="name"
                                            type="text"
                                            className="w-full mt-1"
                                            value={form.data.name}
                                            onChange={(e) => form.setData('name', e.target.value)}
                                            placeholder={
                                                form.data.type === 'expense'
                                                    ? 'e.g. Netflix, House Rent, Fiber Internet'
                                                    : 'e.g. Acme Corp, Monthly Salary, Retainer'
                                            }
                                            required
                                        />
                                        <InputError message={form.errors.name} className="mt-1.5" />
                                    </div>
                                </>
                            )}

                            {/* Recurrence Cadence */}
                            <div>
                                <InputLabel htmlFor="frequency" value="Recurrence Cadence" />
                                <select
                                    id="frequency"
                                    className="form-select"
                                    value={form.data.frequency}
                                    onChange={(e) => form.setData('frequency', e.target.value as any)}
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

                            {/* First / Next Due Date using our own DatePicker */}
                            <div>
                                <InputLabel value="First / Next Due Date" />
                                <DatePicker
                                    value={form.data.next_due_date}
                                    onChange={(val) => form.setData('next_due_date', val)}
                                    placeholder="Select Due Date"
                                    className="w-full mt-1"
                                    align="auto"
                                />
                                <InputError message={form.errors.next_due_date} className="mt-1.5" />
                            </div>

                            {/* Total Cycles (Optional Installments) */}
                            <div>
                                <InputLabel htmlFor="total_cycles" value="Total Cycles (Optional)" />
                                <TextInput
                                    id="total_cycles"
                                    type="number"
                                    min="1"
                                    className="w-full mt-1"
                                    value={form.data.total_cycles}
                                    onChange={(e) => form.setData('total_cycles', e.target.value)}
                                    placeholder="Leave blank for ongoing"
                                />
                                <span className="text-[10px] font-mono text-slate-500 mt-1 block">
                                    e.g. 12 or 24 for EMIs / fixed lease
                                </span>
                                <InputError message={form.errors.total_cycles} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="billing_day" value="Billing Day (1-31, Optional)" />
                                <TextInput
                                    id="billing_day"
                                    type="number"
                                    min="1"
                                    max="31"
                                    className="w-full mt-1"
                                    value={form.data.billing_day}
                                    onChange={(e) => form.setData('billing_day', e.target.value)}
                                    placeholder="15"
                                />
                                <InputError message={form.errors.billing_day} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel value="End Date (Optional)" />
                                <DatePicker
                                    value={form.data.end_date}
                                    onChange={(val) => form.setData('end_date', val)}
                                    placeholder="Ongoing if blank"
                                    className="w-full mt-1"
                                    align="auto"
                                />
                                <InputError message={form.errors.end_date} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="reminder_days" value="Reminder Days in Advance" />
                                <TextInput
                                    id="reminder_days"
                                    type="number"
                                    min="0"
                                    max="30"
                                    className="w-full mt-1"
                                    value={form.data.reminder_days}
                                    onChange={(e) => form.setData('reminder_days', e.target.value)}
                                    placeholder="3"
                                />
                                <InputError message={form.errors.reminder_days} className="mt-1.5" />
                            </div>

                            {/* Description / Notes */}
                            <div className="md:col-span-2">
                                <InputLabel
                                    htmlFor="description"
                                    value={
                                        form.data.type === 'transfer'
                                            ? 'Transfer Description / Note'
                                            : 'Description / Contract Notes'
                                    }
                                />
                                <TextInput
                                    id="description"
                                    type="text"
                                    className="w-full mt-1"
                                    value={form.data.description}
                                    onChange={(e) => form.setData('description', e.target.value)}
                                    placeholder={
                                        form.data.type === 'transfer'
                                            ? 'e.g. Monthly savings allocation, Wallet cash-in'
                                            : form.data.type === 'income'
                                            ? 'Contract terms, client agreement, or salary notes...'
                                            : 'Contract terms, account reference, or renewal notes...'
                                    }
                                />
                                <InputError message={form.errors.description} className="mt-1.5" />
                            </div>

                            {/* Auto Record Checkbox */}
                            <div className="md:col-span-2 flex items-center gap-2 pt-2 border-t border-slate-100">
                                <Checkbox
                                    id="auto_record"
                                    checked={form.data.auto_record}
                                    onChange={(e) => form.setData('auto_record', e.target.checked)}
                                />
                                <label
                                    htmlFor="auto_record"
                                    className="text-slate-700 text-xs font-mono font-semibold cursor-pointer"
                                >
                                    {form.data.type === 'income'
                                        ? 'Auto-record credit transaction in ledger at 02:00 AM on due date'
                                        : form.data.type === 'transfer'
                                        ? 'Auto-record transfer between accounts at 02:00 AM on due date'
                                        : 'Auto-record debit expense in ledger at 02:00 AM on due date'}
                                </label>
                            </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closeModal}>
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton type="submit" disabled={form.processing}>
                                {editingItem ? 'Save Changes' : 'Record Recurring'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Unified Settle Commitment Modal */}
                <SettleRecurringModal
                    isOpen={isSettleModalOpen}
                    onClose={closeSettleModal}
                    item={settleItem}
                    accounts={accounts}
                />

                <SettlementHistoryModal
                    isOpen={isHistoryModalOpen}
                    onClose={() => setIsHistoryModalOpen(false)}
                    schedule={historyItem}
                    onSettleRequested={(item) => {
                        setIsHistoryModalOpen(false);
                        openSettleModal(item);
                    }}
                />

                {/* Category Modal - Unrestricted for all recurring types */}
                <CategoryModal
                    isOpen={isCategoryModalOpen}
                    onClose={() => setIsCategoryModalOpen(false)}
                    customCategories={customCategories}
                    defaultType={form.data.type}
                    onCategoryCreated={(categoryName, categoryObj) => {
                        if (categoryObj) {
                            form.setData('category_id', categoryObj.id);
                        } else {
                            const newCat = categories.find(
                                (c) => c.name.toLowerCase() === categoryName.trim().toLowerCase()
                            );
                            if (newCat) form.setData('category_id', newCat.id);
                        }
                    }}
                />
                <ConfirmDialog
                    isOpen={!!confirmAction}
                    onClose={() => setConfirmAction(null)}
                    onConfirm={() => confirmAction?.onConfirm()}
                    title={confirmAction?.title ?? ''}
                    message={confirmAction?.message ?? ''}
                    confirmLabel={confirmAction?.confirmLabel}
                    tone={confirmAction?.tone}
                />
            </div>
        </AppLayout>
    );
}
