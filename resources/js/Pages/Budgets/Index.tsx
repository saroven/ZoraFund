import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    PieChart,
    Plus,
    Calendar,
    AlertTriangle,
    CheckCircle2,
    Edit2,
    Trash2,
    X,
    ChevronLeft,
    ChevronRight,
    TrendingUp,
    ShieldAlert,
    Wallet,
    Tag
} from 'lucide-react';
import { useState, useMemo, useEffect } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import DataView, { Column } from '@/Components/DataView';
import StatusPill from '@/Components/StatusPill';
import ProgressBar from '@/Components/ProgressBar';
import CategoryModal from '@/Components/CategoryModal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import { useCurrency } from '@/hooks/useCurrency';

interface Category {
    id: string;
    name: string;
    color: string | null;
    icon: string | null;
}

interface CategoryBudget {
    id: string | null;
    category_id: string;
    category_name: string;
    category_color: string | null;
    budget_amount: number;
    spent_amount: number;
    remaining: number;
    percentage: number;
    status: 'good' | 'warning' | 'exceeded' | 'unbudgeted';
    notes: string | null;
}

interface Overview {
    month: string;
    month_label: string;
    total_budgeted: number;
    total_spent: number;
    remaining_budget: number;
    overall_percentage: number;
    categories: CategoryBudget[];
}

interface Props {
    overview: Overview;
    categories: Category[];
    customCategories?: any[];
}

export default function Index({ overview, categories = [], customCategories }: Props) {
    const { symbol, format } = useCurrency();
    const { url, subscription } = usePage().props as any;
    const maxBudgets = subscription?.entitlements?.max_budgets ?? -1;
    const activeBudgetsCount = useMemo(() => {
        return overview.categories.filter((c) => c.id !== null && c.budget_amount > 0).length;
    }, [overview]);
    const isLimitReached = maxBudgets !== -1 && activeBudgetsCount >= maxBudgets;

    const [searchQuery, setSearchQuery] = useState(() =>
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('search') || '' : '',
    );
    // Re-sync when navigating to the same component
    useEffect(() => {
        try {
            const param = new URL(url as string, window.location.origin).searchParams.get('search') || '';
            setSearchQuery(param);
        } catch {
            /* keep current */
        }
    }, [url]);

    const [selectedStatus, setSelectedStatus] = useState<string>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [selectedCategory, setSelectedCategory] = useState<CategoryBudget | null>(null);

    const form = useForm({
        category_id: '',
        amount: '',
        month: overview.month,
        notes: '',
    });

    const openSetBudgetModal = (item?: CategoryBudget) => {
        if (item) {
            setSelectedCategory(item);
            form.setData({
                category_id: item.category_id,
                amount: item.budget_amount > 0 ? item.budget_amount.toString() : '',
                month: overview.month,
                notes: item.notes || '',
            });
        } else {
            setSelectedCategory(null);
            form.setData({
                category_id: categories.length > 0 ? categories[0].id : '',
                amount: '',
                month: overview.month,
                notes: '',
            });
        }
        form.clearErrors();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setSelectedCategory(null);
        form.reset();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(route('budgets.store'), {
            onSuccess: () => closeModal(),
        });
    };

    const [deleteBudgetId, setDeleteBudgetId] = useState<string | null>(null);

    const deleteBudget = (id: string) => {
        setDeleteBudgetId(id);
    };

    const changeMonth = (offset: number) => {
        const [yearStr, monthStr] = overview.month.split('-');
        let year = parseInt(yearStr);
        let month = parseInt(monthStr) + offset;

        if (month > 12) {
            month = 1;
            year++;
        } else if (month < 1) {
            month = 12;
            year--;
        }

        const formattedMonth = `${year}-${String(month).padStart(2, '0')}`;
        router.get(route('budgets.index'), { month: formattedMonth }, { preserveState: true });
    };

    const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

    // Counts for status tabs
    const statusCounts = useMemo(() => {
        const counts = { all: overview.categories.length, good: 0, warning: 0, exceeded: 0, unbudgeted: 0 };
        overview.categories.forEach(c => {
            if (counts[c.status] !== undefined) {
                counts[c.status]++;
            }
        });
        return counts;
    }, [overview.categories]);

    // Available categories for Set Target Modal (unbudgeted listed first)
    const availableCategories = useMemo(() => {
        if (selectedCategory) {
            return categories;
        }
        const unbudgeted = categories.filter(c => {
            const item = overview.categories.find(b => b.category_id === c.id);
            return !item || item.budget_amount === 0;
        });
        return unbudgeted.length > 0 ? unbudgeted : categories;
    }, [categories, overview.categories, selectedCategory]);

    // Filter categories by search query, category dropdown, and status tab
    const filteredCategories = useMemo(() => {
        return overview.categories.filter((cat) => {
            const q = searchQuery.toLowerCase();
            const matchesSearch =
                cat.category_name.toLowerCase().includes(q) ||
                Boolean(cat.notes && cat.notes.toLowerCase().includes(q));
            const matchesStatus = selectedStatus === 'all' || cat.status === selectedStatus;
            const matchesCategory = selectedCategoryFilter === 'all' || cat.category_id === selectedCategoryFilter;
            return matchesSearch && matchesStatus && matchesCategory;
        });
    }, [overview.categories, searchQuery, selectedStatus, selectedCategoryFilter]);

    // DataView Columns
    const columns: Column<CategoryBudget>[] = [
        {
            key: 'category_name',
            header: 'Expense Category',
            render: (cat) => (
                <div className="flex items-center gap-3">
                    <div className="h-4 w-4 shrink-0 border border-slate-300" style={{ backgroundColor: cat.category_color || '#0f172a' }} />
                    <div>
                        <h4 className="font-serif font-bold text-slate-900 text-sm">{cat.category_name}</h4>
                        {cat.notes && <p className="text-xs font-sans text-slate-500">{cat.notes}</p>}
                    </div>
                </div>
            )
        },
        {
            key: 'budget_amount',
            header: 'Budget Limit',
            align: 'right',
            render: (cat) => (
                <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                    {cat.budget_amount > 0 ? format(cat.budget_amount) : 'Unbudgeted'}
                </span>
            )
        },
        {
            key: 'spent_amount',
            header: 'Actual Spent',
            align: 'right',
            render: (cat) => (
                <span className={`font-mono text-xs font-bold tabular-nums ${cat.status === 'exceeded' ? 'text-rose-700' : 'text-slate-900'}`}>
                    {format(cat.spent_amount)}
                </span>
            )
        },
        {
            key: 'remaining',
            header: 'Remaining',
            align: 'right',
            render: (cat) => (
                <span className={`font-mono text-xs font-bold tabular-nums ${cat.status === 'exceeded' ? 'text-rose-700' : 'text-emerald-800'}`}>
                    {cat.budget_amount > 0 ? (
                        cat.status === 'exceeded' ? `-${format(cat.spent_amount - cat.budget_amount)}` : format(cat.remaining)
                    ) : '—'}
                </span>
            )
        },
        {
            key: 'usage',
            header: 'Usage Progress',
            render: (cat) => (
                <div className="w-36 space-y-1 font-mono text-xs">
                    <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-900">{cat.percentage}%</span>
                    </div>
                    <ProgressBar
                        value={cat.percentage}
                        variant={cat.status === 'exceeded' ? 'danger' : cat.status === 'warning' ? 'warning' : 'default'}
                        ariaLabel={`${cat.category_name} budget usage`}
                        size="md"
                    />
                </div>
            )
        },
        {
            key: 'status',
            header: 'Status',
            render: (cat) => (
                <StatusPill
                    variant={
                        cat.status === 'exceeded' ? 'danger' :
                        cat.status === 'warning' ? 'warning' :
                        cat.status === 'good' ? 'success' : 'neutral'
                    }
                >
                    {cat.status === 'exceeded' ? 'EXCEEDED' :
                     cat.status === 'warning' ? 'HIGH USAGE' :
                     cat.status === 'good' ? 'ON TRACK' : 'UNBUDGETED'}
                </StatusPill>
            )
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (cat) => (
                <div className="flex items-center justify-end gap-1.5">
                    <button
                        onClick={() => openSetBudgetModal(cat)}
                        className="p-1 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                        title="Set Budget"
                        aria-label={`Set budget for ${cat.category_name}`}
                    >
                        <Edit2 className="h-4 w-4" />
                    </button>
                    {cat.id && (
                        <button
                            onClick={() => deleteBudget(cat.id!)}
                            className="p-1 text-slate-500 hover:text-rose-700 transition-colors cursor-pointer"
                            title="Remove Budget"
                            aria-label={`Remove budget for ${cat.category_name}`}
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                    )}
                </div>
            )
        }
    ];

    // DataView Card View Renderer
    const cardRenderer = (cat: CategoryBudget) => (
        <div key={cat.category_id} className="rounded-xl border border-slate-200 shadow-xs bg-white p-6 space-y-4 flex flex-col justify-between h-full">
            <div className="space-y-3">
                <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2.5">
                        <div className="h-4 w-4 shrink-0 border border-slate-300" style={{ backgroundColor: cat.category_color || '#0f172a' }} />
                        <h3 className="font-serif font-bold text-base text-slate-900">{cat.category_name}</h3>
                    </div>

                    <StatusPill
                        variant={
                            cat.status === 'exceeded' ? 'danger' :
                            cat.status === 'warning' ? 'warning' :
                            cat.status === 'good' ? 'success' : 'neutral'
                        }
                    >
                        {cat.status === 'exceeded' ? 'EXCEEDED' :
                         cat.status === 'warning' ? 'HIGH USAGE' :
                         cat.status === 'good' ? 'ON TRACK' : 'UNBUDGETED'}
                    </StatusPill>
                </div>

                <div className="grid grid-cols-2 gap-3 font-mono text-xs pt-1">
                    <div>
                        <span className="text-[10px] text-slate-500 uppercase block">Budget Limit</span>
                        <span className="font-bold text-slate-900 tabular-nums">
                            {cat.budget_amount > 0 ? format(cat.budget_amount) : 'Not Set'}
                        </span>
                    </div>

                    <div>
                        <span className="text-[10px] text-slate-500 uppercase block">Spent</span>
                        <span className={`font-bold tabular-nums ${cat.status === 'exceeded' ? 'text-rose-700' : 'text-slate-900'}`}>
                            {format(cat.spent_amount)}
                        </span>
                    </div>
                </div>

                <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                        <span>Usage</span>
                        <span className="font-bold text-slate-900">{cat.percentage}%</span>
                    </div>
                    <ProgressBar
                        value={cat.percentage}
                        variant={cat.status === 'exceeded' ? 'danger' : cat.status === 'warning' ? 'warning' : 'default'}
                        ariaLabel={`${cat.category_name} budget usage`}
                        size="md"
                    />
                </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between font-mono text-xs">
                <span className="text-[11px] text-slate-500">
                    {cat.budget_amount > 0 ? (
                        cat.status === 'exceeded' ? (
                            <span className="text-rose-700 font-bold flex items-center gap-1">
                                <ShieldAlert className="h-3.5 w-3.5" />
                                Over by {format(cat.spent_amount - cat.budget_amount)}
                            </span>
                        ) : (
                            <span>{format(cat.remaining)} left</span>
                        )
                    ) : (
                        <span>No limit set</span>
                    )}
                </span>

                <div className="flex items-center gap-1">
                    <button
                        onClick={() => openSetBudgetModal(cat)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Set Category Budget"
                        aria-label={`Set budget for ${cat.category_name}`}
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>

                    {cat.id && (
                        <button
                            onClick={() => deleteBudget(cat.id!)}
                            className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                            title="Remove Budget"
                            aria-label={`Remove budget for ${cat.category_name}`}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <AppLayout header="Budgets & Allocation">
            <Head title="Budgets & Allocation" />

            <div className="space-y-6">
                {/* Header Title Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">SPENDING ALLOCATION</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Budgets & Allocation</h2>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs w-full sm:w-auto">
                        {/* Month Selector */}
                        <div className="flex items-center border border-slate-300 bg-white font-mono text-xs w-full sm:w-auto justify-between">
                            <button
                                onClick={() => changeMonth(-1)}
                                className="p-2 hover:bg-slate-100 border-r border-slate-300 text-slate-700 transition-colors cursor-pointer"
                                title="Previous Month"
                                aria-label="Previous Month"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>
                            <span className="px-3 py-1.5 font-bold text-slate-900 text-center text-xs truncate flex-1 sm:flex-none">
                                {overview.month_label}
                            </span>
                            <button
                                onClick={() => changeMonth(1)}
                                className="p-2 hover:bg-slate-100 border-l border-slate-300 text-slate-700 transition-colors cursor-pointer"
                                title="Next Month"
                                aria-label="Next Month"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>

                        <PrimaryButton onClick={() => openSetBudgetModal()} className="flex-1 sm:flex-none justify-center">
                            <Plus className="h-4 w-4 mr-1" />
                            <span>Set Budget</span>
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
                                You have used {activeBudgetsCount} of {maxBudgets} allowed category budget targets for {overview.month_label} on your current {subscription?.plan_name || 'Free'} plan.
                            </span>
                        </div>
                        <span className="text-slate-600 text-[11px]">
                            Upgrade to Pro for unlimited monthly category budgets.
                        </span>
                    </div>
                )}

                {/* Top Summary KPI Cards (2x2 Grid on Mobile, 4-Cols on Desktop) */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Total Budgeted</span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {format(overview.total_budgeted)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Total Spent</span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {format(overview.total_spent)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Remaining Balance</span>
                        <p className={`text-xl sm:text-3xl font-bold tabular-nums truncate ${overview.remaining_budget > 0 ? 'text-emerald-700' : 'text-slate-900'}`}>
                            {format(overview.remaining_budget)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Overall Usage</span>
                        <p className={`text-xl sm:text-3xl font-bold tabular-nums truncate ${
                            overview.overall_percentage > 90 ? 'text-rose-700' :
                            overview.overall_percentage > 70 ? 'text-amber-700' : 'text-slate-900'
                        }`}>
                            {overview.overall_percentage}%
                        </p>
                    </div>
                </div>

                {/* Status Tab Filters */}
                <div className="border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs scrollbar-none flex-nowrap">
                        {[
                            { key: 'all', label: `All (${statusCounts.all})` },
                            { key: 'good', label: `On Track (${statusCounts.good})` },
                            { key: 'warning', label: `High Usage (${statusCounts.warning})` },
                            { key: 'exceeded', label: `Exceeded (${statusCounts.exceeded})` },
                            { key: 'unbudgeted', label: `Unbudgeted (${statusCounts.unbudgeted})` },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setSelectedStatus(tab.key)}
                                aria-pressed={selectedStatus === tab.key}
                                className={`px-3 py-1.5 font-bold uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    selectedStatus === tab.key
                                        ? 'border-slate-900 bg-slate-900 text-white'
                                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* DataView Main Table / Cards View */}
                <DataView
                    data={filteredCategories}
                    columns={columns}
                    cardRenderer={cardRenderer}
                    keyExtractor={(item) => item.category_id}
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search categories..."
                    emptyMessage="No records found matching your criteria."
                    defaultView="list"
                />

                {/* Set / Edit Category Budget Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="md">
                    <form onSubmit={submit} className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">BUDGET ALLOCATION</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">
                                    {selectedCategory ? `Edit Budget: ${selectedCategory.category_name}` : 'Set Category Budget'}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Close modal"
                                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {!selectedCategory?.id && isLimitReached && (
                            <div className="p-3 bg-rose-50 border border-rose-300 text-rose-900 text-xs font-mono font-bold">
                                ⚠ Plan Limit Reached: Your {subscription?.plan_name || 'Free'} plan allows up to {maxBudgets} budget targets per month ({activeBudgetsCount}/{maxBudgets} used). Please upgrade to Pro to set more budgets.
                            </div>
                        )}

                        <div className="space-y-4 font-mono text-xs">
                            <div>
                                <div className="flex items-center justify-between">
                                    <InputLabel htmlFor="budget_category" value="Category" />
                                    {!selectedCategory && (
                                        <button
                                            type="button"
                                            onClick={() => setIsCategoryModalOpen(true)}
                                            className="text-[11px] font-mono font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer transition-colors"
                                        >
                                            <Plus className="h-3 w-3" />
                                            <span>New Category</span>
                                        </button>
                                    )}
                                </div>
                                <select
                                    id="budget_category"
                                    className="form-select"
                                    value={form.data.category_id}
                                    onChange={(e) => form.setData('category_id', e.target.value)}
                                    required
                                    disabled={!!selectedCategory}
                                >
                                    <option value="">Select Expense Category</option>
                                    {availableCategories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                </select>
                                <InputError message={form.errors.category_id} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="budget_amount" value={`Monthly Budget Limit (${overview.month_label})`} />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                    <input
                                        id="budget_amount"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-xl font-mono font-bold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                        value={form.data.amount}
                                        onChange={(e) => form.setData('amount', e.target.value)}
                                        required
                                        placeholder="0.00"
                                    />
                                </div>
                                <InputError message={form.errors.amount} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="budget_notes" value="Notes (Optional)" />
                                <TextInput
                                    id="budget_notes"
                                    type="text"
                                    className="w-full mt-1"
                                    value={form.data.notes}
                                    onChange={(e) => form.setData('notes', e.target.value)}
                                    placeholder="e.g. strict limit for groceries"
                                />
                                <InputError message={form.errors.notes} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton
                                type="button"
                                onClick={closeModal}
                            >
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton
                                type="submit"
                                disabled={form.processing}
                            >
                                Save Budget
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>
            </div>

            {/* Manage & Add Custom Category Modal */}
            <CategoryModal
                isOpen={isCategoryModalOpen}
                onClose={() => setIsCategoryModalOpen(false)}
                customCategories={customCategories}
                defaultType="expense"
                restrictType="expense"
            />
            <ConfirmDialog
                isOpen={!!deleteBudgetId}
                onClose={() => setDeleteBudgetId(null)}
                onConfirm={() => deleteBudgetId && router.delete(route('budgets.destroy', deleteBudgetId))}
                title="Remove Budget"
                message="Are you sure you want to remove this category budget?"
                confirmLabel="Remove Budget"
            />
        </AppLayout>
    );
}
