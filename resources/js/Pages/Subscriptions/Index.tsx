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
    Tag,
    Zap,
    Check
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import DatePicker from '@/Components/DatePicker';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import Checkbox from '@/Components/Checkbox';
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

interface SubscriptionItem {
    id: string;
    name: string;
    description: string | null;
    amount: number;
    frequency: 'daily' | 'weekly' | 'fortnightly' | 'monthly' | 'quarterly' | 'yearly';
    billing_day: number | null;
    next_due_date: string;
    last_paid_date: string | null;
    status: 'active' | 'paused' | 'cancelled';
    auto_record: boolean;
    reminder_days: number;
    account_id: string | null;
    account?: Account | null;
    category_id: string | null;
    category?: Category | null;
    days_until_due: number;
    is_overdue: boolean;
    is_due_soon: boolean;
    monthly_cost: number;
    yearly_cost: number;
}

interface Summary {
    active_count: number;
    overdue_count: number;
    due_soon_count: number;
    total_monthly_cost: number;
    total_yearly_cost: number;
}

interface Props {
    subscriptions: SubscriptionItem[];
    summary: Summary;
    accounts: Account[];
    categories: Category[];
    customCategories?: Category[];
}

export default function Index({
    subscriptions = [],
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

    // Re-sync when navigating to the same component (Inertia doesn't remount).
    useEffect(() => {
        try {
            const param = new URL(url as string, window.location.origin).searchParams.get('search') || '';
            setSearchQuery(param);
        } catch {
            /* keep current */
        }
    }, [url]);

    const [selectedTab, setSelectedTab] = useState<string>('all');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [editingSub, setEditingSub] = useState<SubscriptionItem | null>(null);

    const totals = summary ?? {
        active_count: 0,
        overdue_count: 0,
        due_soon_count: 0,
        total_monthly_cost: 0,
        total_yearly_cost: 0,
    };

    const form = useForm({
        name: '',
        description: '',
        amount: '',
        category_id: '',
        frequency: 'monthly',
        billing_day: '',
        next_due_date: new Date().toISOString().split('T')[0],
        reminder_days: '3',
        auto_record: false,
        account_id: '',
    });

    const openCreateModal = () => {
        setEditingSub(null);
        form.reset();
        form.setData({
            name: '',
            description: '',
            amount: '',
            category_id: '',
            frequency: 'monthly',
            billing_day: '',
            next_due_date: new Date().toISOString().split('T')[0],
            reminder_days: '3',
            auto_record: false,
            account_id: accounts.length > 0 ? accounts[0].id : '',
        });
        form.clearErrors();
        setIsModalOpen(true);
    };

    const openEditModal = (sub: SubscriptionItem) => {
        setEditingSub(sub);
        form.setData({
            name: sub.name,
            description: sub.description || '',
            amount: sub.amount.toString(),
            category_id: sub.category_id || '',
            frequency: sub.frequency,
            billing_day: sub.billing_day ? sub.billing_day.toString() : '',
            next_due_date: sub.next_due_date.split('T')[0],
            reminder_days: sub.reminder_days ? sub.reminder_days.toString() : '3',
            auto_record: sub.auto_record,
            account_id: sub.account_id || '',
        });
        form.clearErrors();
        setIsModalOpen(true);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingSub) {
            form.put(route('subscriptions.update', editingSub.id), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    form.reset();
                },
            });
        } else {
            form.post(route('subscriptions.store'), {
                onSuccess: () => {
                    setIsModalOpen(false);
                    form.reset();
                },
            });
        }
    };

    const handleDelete = (sub: SubscriptionItem) => {
        if (confirm(`Are you sure you want to remove ${sub.name}?`)) {
            router.delete(route('subscriptions.destroy', sub.id));
        }
    };

    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentSub, setPaymentSub] = useState<SubscriptionItem | null>(null);

    const paymentForm = useForm({
        paid_date: new Date().toISOString().split('T')[0],
        account_id: '',
        record_transaction: true,
    });

    const openPaymentModal = (sub: SubscriptionItem) => {
        setPaymentSub(sub);
        const defaultAccount = sub.account_id || (accounts.length > 0 ? accounts[0].id : '');
        paymentForm.setData({
            paid_date: new Date().toISOString().split('T')[0],
            account_id: defaultAccount,
            record_transaction: accounts.length > 0,
        });
        paymentForm.clearErrors();
        setIsPaymentModalOpen(true);
    };

    const closePaymentModal = () => {
        setIsPaymentModalOpen(false);
        setPaymentSub(null);
        paymentForm.reset();
    };

    const handlePaymentSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!paymentSub) return;

        paymentForm.post(route('subscriptions.mark-paid', paymentSub.id), {
            onSuccess: () => closePaymentModal(),
        });
    };

    const handleToggleStatus = (sub: SubscriptionItem) => {
        router.post(route('subscriptions.toggle-status', sub.id));
    };

    // Calculate filter tab counts
    const tabCounts = useMemo(() => {
        const counts = {
            all: subscriptions.length,
            active: 0,
            due_soon: 0,
            overdue: 0,
            paused: 0,
            cancelled: 0,
        };
        subscriptions.forEach((sub) => {
            if (sub.status === 'active') counts.active++;
            if (sub.status === 'active' && sub.is_due_soon) counts.due_soon++;
            if (sub.status === 'active' && sub.is_overdue) counts.overdue++;
            if (sub.status === 'paused') counts.paused++;
            if (sub.status === 'cancelled') counts.cancelled++;
        });
        return counts;
    }, [subscriptions]);

    // Filtered subscriptions
    const filteredSubscriptions = useMemo(() => {
        return subscriptions.filter((sub) => {
            const matchesSearch =
                sub.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (sub.description && sub.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (sub.account && sub.account.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
                (sub.category && sub.category.name.toLowerCase().includes(searchQuery.toLowerCase()));

            const matchesCategory =
                selectedCategory === 'all' ||
                (selectedCategory === '' && !sub.category_id) ||
                (sub.category_id || '') === selectedCategory;

            let matchesTab = true;
            if (selectedTab === 'active') matchesTab = sub.status === 'active';
            else if (selectedTab === 'due_soon') matchesTab = sub.status === 'active' && sub.is_due_soon;
            else if (selectedTab === 'overdue') matchesTab = sub.status === 'active' && sub.is_overdue;
            else if (selectedTab === 'paused') matchesTab = sub.status === 'paused';
            else if (selectedTab === 'cancelled') matchesTab = sub.status === 'cancelled';

            return matchesSearch && matchesCategory && matchesTab;
        });
    }, [subscriptions, searchQuery, selectedCategory, selectedTab]);

    const frequencyLabels: Record<string, string> = {
        daily: 'Daily',
        weekly: 'Weekly',
        fortnightly: 'Fortnightly',
        monthly: 'Monthly',
        quarterly: 'Quarterly',
        yearly: 'Yearly',
    };

    // DataView Columns Definition (List / Table Mode)
    const columns: Column<SubscriptionItem>[] = [
        {
            key: 'name',
            header: 'Subscription & Category',
            render: (sub) => (
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <h4 className="font-serif font-bold text-slate-900 text-sm">{sub.name}</h4>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-300 bg-background text-slate-700 uppercase">
                            {frequencyLabels[sub.frequency] || sub.frequency}
                        </span>
                        {sub.auto_record && (
                            <span
                                className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-900 bg-slate-900 text-white uppercase inline-flex items-center gap-0.5"
                                title="Auto-records expense in ledger on mark paid"
                            >
                                <Zap className="h-2.5 w-2.5" />
                                <span>Auto</span>
                            </span>
                        )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                        {sub.category ? (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600">
                                {sub.category.color && (
                                    <span
                                        className="h-2 w-2 rounded-full inline-block shrink-0"
                                        style={{ backgroundColor: sub.category.color }}
                                    />
                                )}
                                <span>{sub.category.name}</span>
                            </span>
                        ) : (
                            <span className="font-mono text-[11px] text-slate-400">Uncategorized</span>
                        )}
                        {sub.description && (
                            <span className="truncate max-w-xs text-slate-400" title={sub.description}>
                                • {sub.description}
                            </span>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: 'amount',
            header: 'Billing Amount',
            align: 'right',
            render: (sub) => (
                <div className="space-y-0.5 font-mono text-xs">
                    <span className="font-bold text-slate-900 tabular-nums block text-sm">
                        {formatCurrency(sub.amount)}
                    </span>
                    <span className="text-[10px] text-slate-500 uppercase block">
                        /{sub.frequency}
                        {sub.frequency !== 'monthly' && (
                            <span className="text-slate-400 ml-1">
                                (~{formatCurrency(sub.monthly_cost)}/mo)
                            </span>
                        )}
                    </span>
                </div>
            ),
        },
        {
            key: 'next_due',
            header: 'Next Due & Schedule',
            render: (sub) => (
                <div className="space-y-1 font-mono text-xs">
                    <div className="flex items-center gap-1.5 text-slate-900 font-bold">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span>{formatDisplayDate(sub.next_due_date)}</span>
                    </div>
                    <div>
                        {sub.is_overdue ? (
                            <StatusPill variant="danger" className="gap-1 text-[10px] py-0 px-1.5">
                                <AlertCircle className="h-2.5 w-2.5" />
                                <span>Overdue by {Math.abs(sub.days_until_due)}d</span>
                            </StatusPill>
                        ) : sub.is_due_soon ? (
                            <StatusPill variant="warning" className="gap-1 text-[10px] py-0 px-1.5">
                                <Clock className="h-2.5 w-2.5" />
                                <span>Due in {sub.days_until_due}d</span>
                            </StatusPill>
                        ) : sub.status === 'active' ? (
                            <StatusPill variant="neutral" className="text-[10px] py-0 px-1.5 text-slate-600">
                                In {sub.days_until_due} days
                            </StatusPill>
                        ) : (
                            <span className="text-[10px] text-slate-400">—</span>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: 'payment_source',
            header: 'Payment Source',
            render: (sub) => (
                <div className="font-mono text-xs">
                    {sub.account ? (
                        <div className="space-y-0.5">
                            <span className="font-bold text-slate-900 block flex items-center gap-1">
                                <CreditCard className="h-3 w-3 text-slate-400" />
                                {sub.account.name}
                            </span>
                            <span className="text-[10px] text-slate-500 uppercase block">
                                {sub.account.type}
                            </span>
                        </div>
                    ) : (
                        <span className="text-slate-400 text-xs">Unlinked</span>
                    )}
                </div>
            ),
        },
        {
            key: 'status',
            header: 'Status',
            render: (sub) => (
                <StatusPill
                    variant={
                        sub.status === 'active'
                            ? 'success'
                            : sub.status === 'paused'
                            ? 'warning'
                            : 'neutral'
                    }
                >
                    {sub.status.toUpperCase()}
                </StatusPill>
            ),
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (sub) => (
                <div className="flex items-center justify-end gap-1.5 font-mono text-xs">
                    {sub.status === 'active' && (
                        <button
                            onClick={() => openPaymentModal(sub)}
                            className="px-2.5 py-1 bg-slate-900 text-white font-mono text-[10px] font-bold uppercase hover:bg-slate-800 transition-colors inline-flex items-center gap-1 cursor-pointer"
                            title="Record payment & advance schedule"
                            aria-label={`Record payment for ${sub.name}`}
                        >
                            <Check className="h-3 w-3" />
                            <span>Mark Paid</span>
                        </button>
                    )}

                    {sub.status !== 'cancelled' && (
                        <button
                            onClick={() => handleToggleStatus(sub)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                            title={sub.status === 'active' ? 'Pause Subscription' : 'Resume Subscription'}
                            aria-label={sub.status === 'active' ? `Pause ${sub.name}` : `Resume ${sub.name}`}
                        >
                            {sub.status === 'active' ? (
                                <Pause className="h-3.5 w-3.5" />
                            ) : (
                                <Play className="h-3.5 w-3.5 text-emerald-600" />
                            )}
                        </button>
                    )}

                    <button
                        onClick={() => openEditModal(sub)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Edit Subscription"
                        aria-label={`Edit ${sub.name}`}
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>

                    <button
                        onClick={() => handleDelete(sub)}
                        className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                        title="Delete Subscription"
                        aria-label={`Delete ${sub.name}`}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            ),
        },
    ];

    // DataView Card Mode Renderer (Grid View)
    const renderSubscriptionCard = (sub: SubscriptionItem) => {
        return (
            <div
                className={`border-2 bg-white p-5 space-y-4 flex flex-col justify-between h-full font-sans transition-all ${
                    sub.is_overdue
                        ? 'border-rose-600 shadow-xs'
                        : sub.is_due_soon
                        ? 'border-amber-500 shadow-xs'
                        : 'border-slate-900'
                }`}
            >
                <div>
                    {/* Card Top Bar */}
                    <div className="flex items-start justify-between border-b border-slate-200 pb-3 gap-2">
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="font-serif font-bold text-slate-900 text-lg">{sub.name}</h4>
                                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-300 bg-background text-slate-700 uppercase">
                                    {frequencyLabels[sub.frequency] || sub.frequency}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 mt-1">
                                {sub.category ? (
                                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-600">
                                        {sub.category.color && (
                                            <span
                                                className="h-2 w-2 rounded-full inline-block shrink-0"
                                                style={{ backgroundColor: sub.category.color }}
                                            />
                                        )}
                                        <span>{sub.category.name}</span>
                                    </span>
                                ) : (
                                    <span className="font-mono text-[11px] text-slate-400">Uncategorized</span>
                                )}
                                {sub.auto_record && (
                                    <span
                                        className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-900 bg-slate-900 text-white uppercase inline-flex items-center gap-0.5"
                                        title="Auto-records expense in ledger"
                                    >
                                        <Zap className="h-2.5 w-2.5" />
                                        <span>Auto</span>
                                    </span>
                                )}
                            </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                            {sub.status !== 'cancelled' && (
                                <button
                                    onClick={() => handleToggleStatus(sub)}
                                    className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                    title={sub.status === 'active' ? 'Pause' : 'Resume'}
                                    aria-label={sub.status === 'active' ? `Pause ${sub.name}` : `Resume ${sub.name}`}
                                >
                                    {sub.status === 'active' ? (
                                        <Pause className="h-3.5 w-3.5" />
                                    ) : (
                                        <Play className="h-3.5 w-3.5 text-emerald-600" />
                                    )}
                                </button>
                            )}
                            <button
                                onClick={() => openEditModal(sub)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                title="Edit Subscription"
                                aria-label={`Edit ${sub.name}`}
                            >
                                <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                                onClick={() => handleDelete(sub)}
                                className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                title="Delete Subscription"
                                aria-label={`Delete ${sub.name}`}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>

                    {/* Amount & Due Date Details */}
                    <div className="space-y-3 my-4 font-mono text-xs">
                        <div className="flex items-baseline justify-between">
                            <span className="text-slate-500 uppercase tracking-wider text-[11px]">Billing Amount</span>
                            <div className="text-right">
                                <span className="font-bold text-slate-900 text-lg tabular-nums">
                                    {formatCurrency(sub.amount)}
                                </span>
                                <span className="text-[10px] text-slate-500 uppercase ml-1">
                                    /{sub.frequency}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[11px]">
                            <span className="text-slate-500 flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                <span>Next Due:</span>
                            </span>
                            <strong className="text-slate-900 font-bold">
                                {formatDisplayDate(sub.next_due_date)}
                            </strong>
                        </div>

                        <div className="flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Countdown:</span>
                            {sub.is_overdue ? (
                                <StatusPill variant="danger" className="gap-1 text-[10px]">
                                    <AlertCircle className="h-2.5 w-2.5" />
                                    <span>Overdue by {Math.abs(sub.days_until_due)} days</span>
                                </StatusPill>
                            ) : sub.is_due_soon ? (
                                <StatusPill variant="warning" className="gap-1 text-[10px]">
                                    <Clock className="h-2.5 w-2.5" />
                                    <span>Due in {sub.days_until_due} days</span>
                                </StatusPill>
                            ) : sub.status === 'paused' ? (
                                <StatusPill variant="warning" className="text-[10px]">Paused</StatusPill>
                            ) : sub.status === 'cancelled' ? (
                                <StatusPill variant="neutral" className="text-[10px]">Cancelled</StatusPill>
                            ) : (
                                <StatusPill variant="success" className="text-[10px]">
                                    Due in {sub.days_until_due} days
                                </StatusPill>
                            )}
                        </div>

                        {sub.account && (
                            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                                <span className="flex items-center gap-1">
                                    <CreditCard className="h-3 w-3" />
                                    <span>Payment Source:</span>
                                </span>
                                <span className="font-bold text-slate-700">{sub.account.name}</span>
                            </div>
                        )}

                        {sub.description && (
                            <p className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-100 line-clamp-2">
                                {sub.description}
                            </p>
                        )}
                    </div>
                </div>

                {/* Card Footer Actions */}
                <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2 text-xs font-mono">
                    <StatusPill
                        variant={
                            sub.status === 'active'
                                ? 'success'
                                : sub.status === 'paused'
                                ? 'warning'
                                : 'neutral'
                        }
                    >
                        {sub.status.toUpperCase()}
                    </StatusPill>

                    {sub.status === 'active' ? (
                        <button
                            onClick={() => openPaymentModal(sub)}
                            className="px-3 py-1.5 bg-slate-900 text-white font-mono text-xs font-bold uppercase hover:bg-slate-800 transition-colors inline-flex items-center gap-1 cursor-pointer"
                            aria-label={`Record payment for ${sub.name}`}
                        >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Mark Paid</span>
                        </button>
                    ) : sub.status === 'paused' ? (
                        <button
                            onClick={() => handleToggleStatus(sub)}
                            className="px-3 py-1.5 border border-slate-900 text-slate-900 font-mono text-xs font-bold uppercase hover:bg-slate-900 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                            <Play className="h-3.5 w-3.5" />
                            <span>Resume</span>
                        </button>
                    ) : null}
                </div>
            </div>
        );
    };

    return (
        <AppLayout header="Subscriptions & Bills">
            <Head title="Subscriptions & Scheduled Bills" />

            <div className="space-y-6 font-sans">
                {/* Header Title Bar matching Debts/Index */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                            RECURRING COMMITMENTS
                        </span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
                            <RefreshCw className="h-7 w-7 text-slate-900 hidden sm:inline" />
                            <span>Subscriptions & Scheduled Bills</span>
                        </h2>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-xs w-full sm:w-auto">
                        <PrimaryButton onClick={openCreateModal} className="flex-1 sm:flex-none justify-center">
                            <Plus className="h-4 w-4 mr-1" />
                            <span>Add Recurring Bill</span>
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

                {/* Top Summary 4-KPI Grid (Matching Debts / Accounts Standards) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            MONTHLY COMMITMENT
                        </span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {formatCurrency(totals.total_monthly_cost)}
                        </p>
                        <span className="text-[10px] text-slate-500 font-mono block truncate">
                            ~{formatCurrency(totals.total_yearly_cost)}/yr projected
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            ACTIVE CONTRACTS
                        </span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {totals.active_count}
                        </p>
                        <span className="text-[10px] text-slate-500 font-mono block truncate">
                            Total recurring plans
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            DUE NEXT 7 DAYS
                        </span>
                        <p
                            className={`font-mono text-xl sm:text-3xl font-bold tabular-nums truncate ${
                                totals.due_soon_count > 0 ? 'text-amber-700' : 'text-slate-900'
                            }`}
                        >
                            {totals.due_soon_count}
                        </p>
                        <span className="text-[10px] text-slate-500 font-mono block truncate">
                            Upcoming schedule window
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            OVERDUE PAYMENTS
                        </span>
                        <p
                            className={`font-mono text-xl sm:text-3xl font-bold tabular-nums truncate ${
                                totals.overdue_count > 0 ? 'text-rose-700' : 'text-slate-900'
                            }`}
                        >
                            {totals.overdue_count}
                        </p>
                        <span className="text-[10px] text-slate-500 font-mono block truncate">
                            {totals.overdue_count > 0 ? 'Immediate action required' : 'All accounts in good standing'}
                        </span>
                    </div>
                </div>

                {/* Status Filter Tabs Bar matching Debts/Index */}
                <div className="border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs scrollbar-none flex-nowrap">
                        {[
                            { key: 'all', label: `All (${tabCounts.all})` },
                            { key: 'active', label: `Active (${tabCounts.active})` },
                            { key: 'due_soon', label: `Due Soon (${tabCounts.due_soon})` },
                            { key: 'overdue', label: `Overdue (${tabCounts.overdue})` },
                            { key: 'paused', label: `Paused (${tabCounts.paused})` },
                            { key: 'cancelled', label: `Cancelled (${tabCounts.cancelled})` },
                        ].map((tab) => (
                            <button
                                key={tab.key}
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

                {/* DataView Reusable Table Component (defaultView="list") with Category Filter Header Action */}
                <DataView<SubscriptionItem>
                    data={filteredSubscriptions}
                    columns={columns}
                    cardRenderer={renderSubscriptionCard}
                    keyExtractor={(sub) => sub.id}
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search subscription name, category, or account..."
                    emptyMessage="No recurring subscriptions found matching your criteria."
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
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    }
                />
            </div>

            {/* Create / Edit Subscription Modal */}
            <Modal show={isModalOpen} onClose={() => setIsModalOpen(false)} maxWidth="3xl">
                <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white font-mono">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div>
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                                RECURRING OBLIGATION
                            </span>
                            <h2 className="font-serif text-2xl font-bold text-slate-900">
                                {editingSub ? 'Edit Subscription Record' : 'Register Recurring Subscription'}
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

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="md:col-span-2">
                            <InputLabel htmlFor="amount" value="Billing Amount (BDT)" />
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

                        <div className="md:col-span-2">
                            <InputLabel htmlFor="name" value="Subscription / Bill Name" />
                            <TextInput
                                id="name"
                                type="text"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                className="w-full mt-1 bg-background border-slate-300 text-xs font-mono font-semibold"
                                placeholder="e.g. Netflix Premium, House Rent, Fiber ISP"
                                required
                            />
                            <InputError message={form.errors.name} className="mt-1.5" />
                        </div>

                        <div>
                            <div className="flex items-center justify-between">
                                <InputLabel htmlFor="category_id" value="Category" />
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
                                    .filter((cat) => cat.type !== 'income' && cat.type !== 'credit')
                                    .map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                            </select>
                            <InputError message={form.errors.category_id} className="mt-1.5" />
                        </div>

                        <div>
                            <InputLabel htmlFor="frequency" value="Billing Frequency" />
                            <select
                                id="frequency"
                                value={form.data.frequency}
                                onChange={(e) => form.setData('frequency', e.target.value as any)}
                                className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
                            >
                                <option value="monthly">Monthly</option>
                                <option value="yearly">Yearly</option>
                                <option value="quarterly">Quarterly</option>
                                <option value="fortnightly">Fortnightly</option>
                                <option value="weekly">Weekly</option>
                                <option value="daily">Daily</option>
                            </select>
                            <InputError message={form.errors.frequency} className="mt-1.5" />
                        </div>

                        <div>
                            <InputLabel htmlFor="next_due_date" value="Next Due Date" />
                            <DatePicker
                                value={form.data.next_due_date}
                                onChange={(date) => form.setData('next_due_date', date)}
                                className="mt-1 block w-full bg-background"
                            />
                            <InputError message={form.errors.next_due_date} className="mt-1.5" />
                        </div>

                        <div>
                            <InputLabel htmlFor="account_id" value="Payment Source (Auto-Record Account)" />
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

                        <div className="md:col-span-2">
                            <InputLabel htmlFor="description" value="Description & Contract Notes" />
                            <TextInput
                                id="description"
                                type="text"
                                value={form.data.description}
                                onChange={(e) => form.setData('description', e.target.value)}
                                className="w-full mt-1 bg-background border-slate-300 text-xs font-mono font-semibold"
                                placeholder="Account ID, renewal terms, or contract details..."
                            />
                            <InputError message={form.errors.description} className="mt-1.5" />
                        </div>

                        <div className="md:col-span-2 flex items-center gap-2 pt-1 border-t border-slate-100">
                            <input
                                type="checkbox"
                                id="auto_record"
                                checked={form.data.auto_record}
                                onChange={(e) => form.setData('auto_record', e.target.checked)}
                                className="border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                            />
                            <label htmlFor="auto_record" className="text-slate-700 text-xs cursor-pointer font-mono font-semibold">
                                Auto-record expense transaction in ledger on Mark Paid
                            </label>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200 font-mono text-xs">
                        <SecondaryButton type="button" onClick={() => setIsModalOpen(false)}>
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton disabled={form.processing}>
                            {editingSub ? 'Save Subscription' : 'Create Subscription'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Record Subscription Payment Modal */}
            <Modal show={isPaymentModalOpen} onClose={closePaymentModal} maxWidth="md">
                <form onSubmit={handlePaymentSubmit} className="p-6 sm:p-8 space-y-6 bg-white font-sans">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div>
                            <span className="text-[10px] sm:text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                                RECURRING BILL SETTLEMENT
                            </span>
                            <h3 className="font-serif text-2xl font-bold text-slate-900">Record Payment</h3>
                        </div>
                        <button
                            type="button"
                            onClick={closePaymentModal}
                            aria-label="Close payment modal"
                            className="p-1.5 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {paymentSub && (
                        <div className="border-2 border-slate-900 bg-white p-4 space-y-3 font-mono text-xs">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                        SUBSCRIPTION / BILL
                                    </span>
                                    <p className="font-bold text-slate-900 text-sm">{paymentSub.name}</p>
                                </div>
                                <div className="text-right">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                        SCHEDULED AMOUNT
                                    </span>
                                    <p className="font-bold text-slate-900 text-base tabular-nums">
                                        {formatCurrency(paymentSub.amount)}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2 border-t border-slate-200">
                                <span>Frequency: <strong className="uppercase">{paymentSub.frequency}</strong></span>
                                <span>Due Date: <strong>{formatDisplayDate(paymentSub.next_due_date)}</strong></span>
                            </div>
                        </div>
                    )}

                    <div className="space-y-4 font-mono text-xs">
                        {/* Payment Date */}
                        <div>
                            <InputLabel htmlFor="payment_paid_date" value="Payment Date" />
                            <input
                                id="payment_paid_date"
                                type="date"
                                required
                                value={paymentForm.data.paid_date}
                                onChange={(e) => paymentForm.setData('paid_date', e.target.value)}
                                className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
                            />
                            <InputError message={paymentForm.errors.paid_date} className="mt-1.5" />
                        </div>

                        {/* Record Transaction Checkbox */}
                        <div className="border border-slate-200 p-3 bg-slate-50 space-y-2">
                            <label className="flex items-center gap-2 cursor-pointer select-none">
                                <Checkbox
                                    checked={paymentForm.data.record_transaction}
                                    onChange={(e) => paymentForm.setData('record_transaction', e.target.checked)}
                                />
                                <span className="text-xs font-bold text-slate-900 uppercase">
                                    Record debit transaction in ledger
                                </span>
                            </label>
                            <p className="text-[11px] text-slate-500 font-sans pl-6">
                                Deducts {paymentSub ? formatCurrency(paymentSub.amount) : 'the bill amount'} from your chosen account and logs an audited ledger transaction.
                            </p>
                        </div>

                        {/* Pay From Account (Enabled if record_transaction is true) */}
                        {paymentForm.data.record_transaction && (
                            <div>
                                <InputLabel htmlFor="payment_account_id" value="Pay From Account" />
                                <select
                                    id="payment_account_id"
                                    required={paymentForm.data.record_transaction}
                                    disabled={accounts.length === 0}
                                    className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none cursor-pointer disabled:bg-slate-100 disabled:cursor-not-allowed"
                                    value={paymentForm.data.account_id}
                                    onChange={(e) => paymentForm.setData('account_id', e.target.value)}
                                >
                                    <option value="" disabled>Select account</option>
                                    {accounts.map((acc: Account) => (
                                        <option key={acc.id} value={acc.id}>
                                            {acc.name} {acc.balance !== undefined ? `(${formatCurrency(acc.balance)})` : ''}
                                        </option>
                                    ))}
                                </select>
                                {accounts.length === 0 && (
                                    <p className="mt-1 text-[11px] text-amber-700 font-sans">
                                        No active accounts found. Uncheck ledger recording to advance schedule without account deduction.
                                    </p>
                                )}
                                <InputError message={paymentForm.errors.account_id} className="mt-1.5" />
                            </div>
                        )}
                    </div>

                    <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                        <SecondaryButton type="button" onClick={closePaymentModal}>
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton disabled={paymentForm.processing}>
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            <span>Confirm Payment</span>
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Manage & Add Custom Category Modal */}
            <CategoryModal
                isOpen={isCategoryModalOpen}
                onClose={() => setIsCategoryModalOpen(false)}
                customCategories={customCategories}
                defaultType="expense"
                restrictType="expense"
            />
        </AppLayout>
    );
}
