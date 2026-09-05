import AppLayout from '@/Layouts/AppLayout';
import { Head, useForm, router, usePage } from '@inertiajs/react';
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
    CreditCard
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import DatePicker from '@/Components/DatePicker';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import StatusPill from '@/Components/StatusPill';
import { formatCurrency, formatDisplayDate } from '@/lib/formatters';

interface Account {
    id: string;
    name: string;
    type: string;
}

interface Category {
    id: string;
    name: string;
    type: string;
    color?: string | null;
    icon?: string | null;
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
}

export default function Index({ subscriptions = [], summary, accounts = [], categories = [] }: Props) {
    const { url } = usePage();
    const [searchQuery, setSearchQuery] = useState(() =>
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('search') || '' : '',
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
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [selectedStatus, setSelectedStatus] = useState<string>('all');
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

    const categoryForm = useForm({
        name: '',
        type: 'expense',
        color: '#0f172a',
    });

    const submitCategory = (e: React.FormEvent) => {
        e.preventDefault();
        categoryForm.post(route('categories.store'), {
            onSuccess: () => {
                categoryForm.reset();
            },
        });
    };

    const deleteCategory = (id: string) => {
        if (confirm('Delete this category? Subscriptions using it will become Uncategorized.')) {
            router.delete(route('categories.destroy', id));
        }
    };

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

    const handleMarkPaid = (sub: SubscriptionItem) => {
        router.post(route('subscriptions.mark-paid', sub.id));
    };

    const handleToggleStatus = (sub: SubscriptionItem) => {
        router.post(route('subscriptions.toggle-status', sub.id));
    };

    const filteredSubscriptions = useMemo(() => {
        return subscriptions.filter(sub => {
            const matchesSearch = sub.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (sub.description && sub.description.toLowerCase().includes(searchQuery.toLowerCase()));
            const matchesCategory = selectedCategory === 'all' || (sub.category_id || '') === selectedCategory;
            const matchesStatus = selectedStatus === 'all' || sub.status === selectedStatus;

            return matchesSearch && matchesCategory && matchesStatus;
        });
    }, [subscriptions, searchQuery, selectedCategory, selectedStatus]);

    return (
        <AppLayout header="Subscriptions & Bills">
            <Head title="Subscriptions & Bills" />

            <div className="space-y-6">
                {/* Header & Primary Action */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                        <h2 className="font-serif text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
                            <RefreshCw className="h-6 w-6 text-slate-900" />
                            <span>Subscriptions & Scheduled Bills</span>
                        </h2>
                        <p className="text-xs font-mono text-slate-500 mt-1">
                            Track recurring obligations, automated ledger postings, and due-date alerts.
                        </p>
                    </div>

                    <PrimaryButton onClick={openCreateModal}>
                        <Plus className="h-4 w-4" />
                        <span>Add Recurring Bill</span>
                    </PrimaryButton>
                </div>

                {/* Summary Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
                    <div className="border border-slate-900 bg-white p-4 space-y-1">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Monthly Commitment</span>
                        <div className="font-serif text-2xl font-bold text-slate-900">{formatCurrency(totals.total_monthly_cost)}</div>
                        <span className="text-[10px] text-slate-400 block font-mono">~{formatCurrency(totals.total_yearly_cost)}/year</span>
                    </div>

                    <div className="border border-slate-900 bg-white p-4 space-y-1">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Active Subscriptions</span>
                        <div className="font-serif text-2xl font-bold text-slate-900">{totals.active_count}</div>
                        <span className="text-[10px] text-slate-500 block">Total recurring contracts</span>
                    </div>

                    <div className={`border p-4 space-y-1 ${totals.overdue_count > 0 ? 'border-rose-600 bg-rose-50/30' : 'border-slate-900 bg-white'}`}>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Overdue Payments</span>
                        <div className={`font-serif text-2xl font-bold ${totals.overdue_count > 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                            {totals.overdue_count}
                        </div>
                        <span className="text-[10px] text-slate-500 block">Immediate action required</span>
                    </div>

                    <div className={`border p-4 space-y-1 ${totals.due_soon_count > 0 ? 'border-amber-500 bg-amber-50/30' : 'border-slate-900 bg-white'}`}>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Due Next 7 Days</span>
                        <div className={`font-serif text-2xl font-bold ${totals.due_soon_count > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
                            {totals.due_soon_count}
                        </div>
                        <span className="text-[10px] text-slate-500 block">Upcoming schedule window</span>
                    </div>
                </div>

                {/* Filter Controls */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 border border-slate-200 font-mono text-xs">
                    <div className="flex-1 min-w-[200px]">
                        <TextInput
                            type="text"
                            placeholder="Search subscription name or notes..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value)}
                            className="border border-slate-300 bg-white text-xs py-1.5 px-2 focus:ring-slate-900 focus:border-slate-900 font-mono"
                        >
                            <option value="all">All Categories</option>
                            <option value="">Uncategorized</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>

                        <button
                            type="button"
                            onClick={() => setIsCategoryModalOpen(true)}
                            className="border border-slate-300 bg-white text-xs py-1.5 px-2 font-mono font-bold text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                        >
                            Manage
                        </button>

                        <select
                            value={selectedStatus}
                            onChange={(e) => setSelectedStatus(e.target.value)}
                            className="border border-slate-300 bg-white text-xs py-1.5 px-2 focus:ring-slate-900 focus:border-slate-900 font-mono"
                        >
                            <option value="all">All Statuses</option>
                            <option value="active">Active Only</option>
                            <option value="paused">Paused Only</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </div>
                </div>

                {/* Subscriptions Grid */}
                {filteredSubscriptions.length === 0 ? (
                    <div className="border border-slate-900 bg-white p-12 text-center space-y-3 font-mono">
                        <RefreshCw className="h-10 w-10 text-slate-400 mx-auto" />
                        <h3 className="font-serif text-lg font-bold text-slate-900">No records found matching your criteria.</h3>
                        <p className="text-xs text-slate-500 max-w-sm mx-auto">
                            Get complete visibility into monthly bill obligations, Netflix/SaaS subscriptions, house rent, and utility commitments.
                        </p>
                        <button
                            onClick={openCreateModal}
                            className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 text-white font-mono text-xs font-bold hover:bg-slate-800 transition-colors"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Add Your First Subscription</span>
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 font-mono">
                        {filteredSubscriptions.map((sub) => {
                            return (
                                <div
                                    key={sub.id}
                                    className={`border bg-white p-4 space-y-3 flex flex-col justify-between transition-all ${
                                        sub.is_overdue
                                            ? 'border-rose-600 shadow-xs'
                                            : sub.is_due_soon
                                            ? 'border-amber-500 shadow-xs'
                                            : 'border-slate-900'
                                    }`}
                                >
                                    {/* Top Header */}
                                    <div className="space-y-1">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="space-y-0.5">
                                                <StatusPill variant="neutral" className="gap-1.5">
                                                    {sub.category?.color && (
                                                        <span
                                                            className="h-2 w-2 rounded-full inline-block"
                                                            style={{ backgroundColor: sub.category.color }}
                                                        />
                                                    )}
                                                    <span>{sub.category?.name || 'Uncategorized'}</span>
                                                </StatusPill>
                                                <h3 className="font-serif text-base font-bold text-slate-900 tracking-tight leading-tight">
                                                    {sub.name}
                                                </h3>
                                            </div>

                                            <div className="text-right">
                                                <span className="font-serif text-lg font-bold text-slate-900 block">
                                                    {formatCurrency(sub.amount)}
                                                </span>
                                                <span className="text-[10px] text-slate-500 block uppercase font-mono">
                                                    /{sub.frequency}
                                                </span>
                                            </div>
                                        </div>

                                        {sub.description && (
                                            <p className="text-[11px] text-slate-500 line-clamp-2">{sub.description}</p>
                                        )}
                                    </div>

                                    {/* Due Date Indicator */}
                                    <div className="border-t border-b border-slate-100 py-2 space-y-1 text-[11px]">
                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-500 flex items-center gap-1">
                                                <Calendar className="h-3 w-3" />
                                                <span>Next Due:</span>
                                            </span>
                                            <strong className="text-slate-900 font-bold">
                                                {formatDisplayDate(sub.next_due_date)}
                                            </strong>
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <span className="text-slate-500">Status & Schedule:</span>
                                            {sub.is_overdue ? (
                                                <StatusPill variant="danger" className="gap-1">
                                                    <AlertCircle className="h-3 w-3" />
                                                    <span>Overdue by {Math.abs(sub.days_until_due)} days</span>
                                                </StatusPill>
                                            ) : sub.is_due_soon ? (
                                                <StatusPill variant="warning" className="gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    <span>Due in {sub.days_until_due} days</span>
                                                </StatusPill>
                                            ) : sub.status === 'paused' ? (
                                                <StatusPill variant="neutral">Paused</StatusPill>
                                            ) : sub.status === 'cancelled' ? (
                                                <StatusPill variant="neutral">Cancelled</StatusPill>
                                            ) : (
                                                <StatusPill variant="success" className="gap-1">
                                                    <span>Due in {sub.days_until_due} days</span>
                                                </StatusPill>
                                            )}
                                        </div>

                                        {sub.account && (
                                            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-0.5">
                                                <span className="flex items-center gap-1">
                                                    <CreditCard className="h-3 w-3" />
                                                    <span>Payment Source:</span>
                                                </span>
                                                <span className="font-bold text-slate-700">{sub.account.name}</span>
                                            </div>
                                        )}
                                    </div>

                                    {/* Action Bar */}
                                    <div className="flex items-center justify-between gap-2 text-xs pt-1">
                                        <button
                                            onClick={() => handleMarkPaid(sub)}
                                            disabled={sub.status !== 'active'}
                                            aria-label={`Mark ${sub.name} as paid`}
                                            className="flex-1 py-1.5 bg-slate-900 text-white hover:bg-slate-800 font-bold transition-colors inline-flex items-center justify-center gap-1 text-[11px] disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed"
                                            title="Mark paid & advance next due date"
                                        >
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            <span>Mark Paid</span>
                                        </button>

                                        {sub.status !== 'cancelled' && (
                                            <button
                                                onClick={() => handleToggleStatus(sub)}
                                                aria-label={sub.status === 'active' ? `Pause ${sub.name}` : `Resume ${sub.name}`}
                                                className="px-2 py-1.5 border border-slate-300 hover:bg-slate-100 font-bold text-slate-700 transition-colors"
                                                title={sub.status === 'active' ? 'Pause subscription' : 'Resume subscription'}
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
                                            aria-label={`Edit ${sub.name}`}
                                            className="px-2 py-1.5 border border-slate-300 hover:bg-slate-100 font-bold text-slate-700 transition-colors"
                                        >
                                            <Edit2 className="h-3.5 w-3.5" />
                                        </button>

                                        <button
                                            onClick={() => handleDelete(sub)}
                                            aria-label={`Delete ${sub.name}`}
                                            className="px-2 py-1.5 border border-slate-300 hover:bg-rose-50 hover:text-rose-600 font-bold transition-colors"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Create/Edit Subscription Modal (Matching Transaction LEDGER Modal design pattern) */}
            <Modal show={isModalOpen} onClose={() => setIsModalOpen(false)} maxWidth="3xl">
                <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white font-mono">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div>
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">RECURRING OBLIGATION</span>
                            <h2 className="font-serif text-2xl font-bold text-slate-900">
                                {editingSub ? 'Edit Subscription Record' : 'Register Recurring Subscription'}
                            </h2>
                        </div>
                        <button type="button" onClick={() => setIsModalOpen(false)} aria-label="Close modal" className="p-1 text-slate-500 hover:text-slate-900">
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
                            <InputLabel htmlFor="category_id" value="Category" />
                            <select
                                id="category_id"
                                value={form.data.category_id}
                                onChange={(e) => form.setData('category_id', e.target.value)}
                                className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
                            >
                                <option value="">Uncategorized</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.id}>
                                        {cat.name} ({cat.type === 'income' || cat.type === 'credit' ? 'Income' : 'Expense'})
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
                                className="border-slate-300 text-slate-900 focus:ring-slate-900"
                            />
                            <label htmlFor="auto_record" className="text-slate-700 text-xs cursor-pointer font-mono font-semibold">
                                Auto-record expense transaction in ledger on Mark Paid
                            </label>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-6 border-t border-slate-200 font-mono text-xs">
                        <SecondaryButton
                            type="button"
                            onClick={() => setIsModalOpen(false)}
                        >
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton disabled={form.processing}>
                            {editingSub ? 'Save Subscription' : 'Create Subscription'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Manage & Add Custom Category Modal (same pattern as Transactions) */}
            <Modal show={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} maxWidth="lg">
                <div className="p-8 space-y-6 bg-white font-sans">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div>
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">TAXONOMY MANAGEMENT</span>
                            <h3 className="font-serif text-2xl font-bold text-slate-900">Custom Categories</h3>
                        </div>
                        <button type="button" onClick={() => setIsCategoryModalOpen(false)} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close categories modal">
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="space-y-2 font-mono text-xs">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Existing Categories</span>
                        <div className="max-h-48 overflow-y-auto space-y-2 border border-slate-200 p-3 bg-background">
                            {categories.length === 0 ? (
                                <p className="text-slate-400 text-center py-3">No categories found.</p>
                            ) : (
                                categories.map((cat) => (
                                    <div key={cat.id} className="flex items-center justify-between p-2 bg-white border border-slate-200">
                                        <div className="flex items-center gap-2">
                                            <span className={`text-[10px] font-bold px-1.5 py-0.5 border ${
                                                cat.type === 'income' || cat.type === 'credit' ? 'border-emerald-300 text-emerald-800 bg-emerald-50' : 'border-slate-300 text-slate-700 bg-slate-50'
                                            }`}>
                                                {cat.type === 'income' || cat.type === 'credit' ? 'Income' : 'Expense'}
                                            </span>
                                            <span className="font-bold text-slate-900">{cat.name}</span>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => deleteCategory(cat.id)}
                                            className="p-1 text-slate-400 hover:text-rose-700 transition-colors cursor-pointer"
                                            title="Delete Category"
                                            aria-label={`Delete category ${cat.name}`}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    <form onSubmit={submitCategory} className="space-y-4 font-mono text-xs pt-4 border-t border-slate-200">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Add New Category</span>
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                            <div className="sm:col-span-7">
                                <InputLabel htmlFor="cat_name" value="Category Name" />
                                <TextInput
                                    id="cat_name"
                                    type="text"
                                    className="w-full mt-1"
                                    value={categoryForm.data.name}
                                    onChange={(e) => categoryForm.setData('name', e.target.value)}
                                    placeholder="e.g. Streaming, Utilities"
                                    required
                                />
                            </div>
                            <div className="sm:col-span-5">
                                <InputLabel htmlFor="cat_type" value="Type" />
                                <select
                                    id="cat_type"
                                    className="w-full mt-1 border border-slate-300 bg-background px-3 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none"
                                    value={categoryForm.data.type}
                                    onChange={(e) => categoryForm.setData('type', e.target.value as any)}
                                >
                                    <option value="expense">Expense</option>
                                    <option value="income">Income</option>
                                </select>
                            </div>
                        </div>
                        <InputError message={categoryForm.errors.name} className="mt-1" />

                        <div className="pt-2 flex items-center justify-end gap-3">
                            <PrimaryButton
                                type="submit"
                                disabled={categoryForm.processing}
                            >
                                Create Category
                            </PrimaryButton>
                        </div>
                    </form>
                </div>
            </Modal>
        </AppLayout>
    );
}
