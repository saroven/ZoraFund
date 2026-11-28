import AppLayout from '@/Layouts/AppLayout';
import { Head, useForm, usePage } from '@inertiajs/react';
import { Plus, Clock, Edit2, Trash2, X, DollarSign, Target, CheckCircle2 } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import DataView, { Column } from '@/Components/DataView';
import DatePicker from '@/Components/DatePicker';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import StatusPill from '@/Components/StatusPill';
import ProgressBar from '@/Components/ProgressBar';
import ConfirmDialog from '@/Components/ConfirmDialog';
import { useCurrency } from '@/hooks/useCurrency';

interface Goal {
    id: string;
    name: string;
    description: string | null;
    target_amount: number;
    current_amount: number;
    currency: string;
    target_date: string | null;
    status: 'active' | 'completed' | 'paused' | 'cancelled';
    priority: 'low' | 'medium' | 'high';
    progress_percentage: number;
    remaining_amount: number;
    days_remaining: number | null;
    is_overdue: boolean;
    is_on_track: boolean;
}

interface Summary {
    total: number;
    active: number;
    completed: number;
    total_target: number;
    total_saved: number;
    overall_progress: number;
}

interface Props {
    goals: Goal[];
    summary: Summary;
    accounts?: { id: string; name: string; balance: number }[];
}

export default function Index({ goals = [], summary, accounts = [] }: Props) {
    const { currency, symbol, format } = useCurrency();
    const { url, subscription } = usePage().props as any;
    const maxGoals = subscription?.entitlements?.max_goals ?? -1;
    const isLimitReached = maxGoals !== -1 && goals.length >= maxGoals;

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
    const [selectedStatus, setSelectedStatus] = useState<string>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

    // Deposit Modal State
    const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
    const [depositGoal, setDepositGoal] = useState<Goal | null>(null);
    const depositForm = useForm({
        amount: '',
        account_id: '',
    });

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        name: '',
        description: '',
        target_amount: '',
        current_amount: '0',
        target_date: '',
        priority: 'medium',
        status: 'active',
    });

    const openCreateModal = () => {
        reset();
        clearErrors();
        setEditingGoal(null);
        setIsModalOpen(true);
    };

    const openEditModal = (goal: Goal) => {
        setEditingGoal(goal);
        setData({
            name: goal.name,
            description: goal.description || '',
            target_amount: goal.target_amount.toString(),
            current_amount: goal.current_amount ? goal.current_amount.toString() : '0',
            target_date: goal.target_date ? goal.target_date.split('T')[0] : '',
            priority: goal.priority || 'medium',
            status: goal.status || 'active',
        });
        clearErrors();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingGoal(null);
        reset();
    };

    const openDepositModal = (goal: Goal) => {
        setDepositGoal(goal);
        depositForm.reset();
        depositForm.clearErrors();
        setIsDepositModalOpen(true);
    };

    const closeDepositModal = () => {
        setIsDepositModalOpen(false);
        setDepositGoal(null);
        depositForm.reset();
    };

    const handleDepositSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!depositGoal) return;

        depositForm.post(route('goals.deposit', depositGoal.id), {
            onSuccess: () => closeDepositModal(),
        });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingGoal) {
            put(route('goals.update', editingGoal.id), {
                onSuccess: () => closeModal(),
            });
        } else {
            post(route('goals.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const [goalToDelete, setGoalToDelete] = useState<Goal | null>(null);

    const handleDeleteGoal = (goal: Goal) => {
        setGoalToDelete(goal);
    };

    const statusCounts = useMemo(() => {
        const counts = { all: goals.length, active: 0, completed: 0, paused: 0 };
        goals.forEach(g => {
            if (counts[g.status as keyof typeof counts] !== undefined) {
                counts[g.status as keyof typeof counts]++;
            }
        });
        return counts;
    }, [goals]);

    const filteredGoals = useMemo(() => {
        return goals.filter((g) => {
            const matchesSearch =
                g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (g.description && g.description.toLowerCase().includes(searchQuery.toLowerCase()));
            const matchesStatus = selectedStatus === 'all' || g.status === selectedStatus;
            return matchesSearch && matchesStatus;
        });
    }, [goals, searchQuery, selectedStatus]);

    // Single source: backend summary (active-scope, weighted). Local
    // recomputation previously disagreed with the widget and API.
    const totalTargetSum = summary?.total_target ?? 0;
    const totalSavedSum = summary?.total_saved ?? 0;
    const totalRemainingSum = Math.max(0, totalTargetSum - totalSavedSum);
    const overallPercent = summary?.overall_progress ?? 0;

    // DataView Table Columns
    const columns: Column<Goal>[] = [
        {
            key: 'name',
            header: 'Goal Name',
            render: (goal) => (
                <div>
                    <div className="flex items-center gap-2">
                        <h4 className="font-serif font-bold text-slate-900 text-sm">{goal.name}</h4>
                        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 border uppercase ${
                            goal.priority === 'high' ? 'border-rose-700 bg-rose-50 text-rose-800' :
                            goal.priority === 'medium' ? 'border-amber-600 bg-amber-50 text-amber-900' : 'border-slate-300 bg-background text-slate-700'
                        }`}>
                            {goal.priority}
                        </span>
                    </div>
                    <p className="text-xs font-sans text-slate-500">{goal.description || 'Savings milestone'}</p>
                </div>
            )
        },
        {
            key: 'progress',
            header: 'Progress',
            render: (goal) => {
                const progress = Math.min(100, Math.round(goal.progress_percentage || 0));
                return (
                    <div className="w-36 space-y-1 font-mono text-xs">
                        <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-900">{progress}%</span>
                            <span className="text-slate-500 tabular-nums">{format(goal.current_amount)}</span>
                        </div>
                        <ProgressBar
                            value={progress}
                            variant={goal.status === 'completed' ? 'success' : 'default'}
                            ariaLabel={`${goal.name} progress`}
                            size="sm"
                        />
                    </div>
                );
            }
        },
        {
            key: 'target',
            header: 'Target Amount',
            align: 'right',
            render: (goal) => (
                <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                    {format(goal.target_amount)}
                </span>
            )
        },
        {
            key: 'status',
            header: 'Status',
            render: (goal) => (
                <StatusPill
                    variant={
                        goal.status === 'completed' ? 'success' :
                        goal.status === 'paused' ? 'warning' : 'neutral'
                    }
                >
                    {goal.status}
                </StatusPill>
            )
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (goal) => (
                <div className="flex items-center justify-end gap-1.5">
                    {goal.status === 'active' && (
                        <button
                            onClick={() => openDepositModal(goal)}
                            className="px-2 py-1 bg-slate-900 text-white font-mono text-[10px] font-bold uppercase hover:bg-slate-800 transition-colors cursor-pointer"
                            aria-label={`Deposit into ${goal.name}`}
                        >
                            + Deposit
                        </button>
                    )}
                    <button
                        onClick={() => openEditModal(goal)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Edit Goal"
                        aria-label={`Edit ${goal.name}`}
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                        onClick={() => handleDeleteGoal(goal)}
                        className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                        title="Delete Goal"
                        aria-label={`Delete ${goal.name}`}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            )
        }
    ];

    // DataView Card View Renderer
    const renderGoalCard = (goal: Goal) => {
        const progress = Math.min(100, Math.round(goal.progress_percentage || 0));
        return (
            <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-5 space-y-4 flex flex-col justify-between h-full">
                <div>
                    <div className="flex items-start justify-between border-b border-slate-200 pb-3 gap-2">
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="font-serif font-bold text-slate-900 text-lg">{goal.name}</h4>
                                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 border uppercase ${
                                    goal.priority === 'high' ? 'border-rose-700 bg-rose-50 text-rose-800' :
                                    goal.priority === 'medium' ? 'border-amber-600 bg-amber-50 text-amber-900' : 'border-slate-300 bg-background text-slate-700'
                                }`}>
                                    {goal.priority}
                                </span>
                            </div>
                            <p className="text-xs font-sans text-slate-500 mt-0.5">{goal.description || 'Target savings milestone'}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                onClick={() => openEditModal(goal)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                title="Edit Goal"
                                aria-label={`Edit ${goal.name}`}
                            >
                                <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                                onClick={() => handleDeleteGoal(goal)}
                                className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                title="Delete Goal"
                                aria-label={`Delete ${goal.name}`}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>

                    <div className="space-y-3 my-4">
                        <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-slate-500 uppercase">Progress</span>
                            <span className="font-bold text-slate-900 tabular-nums">{progress}%</span>
                        </div>

                        <ProgressBar
                            value={progress}
                            variant={goal.status === 'completed' ? 'success' : 'default'}
                            ariaLabel={`${goal.name} progress`}
                            size="md"
                        />

                        <div className="flex flex-wrap items-center justify-between text-xs font-mono pt-1 gap-1">
                            <span className="font-bold text-slate-900 tabular-nums">{format(goal.current_amount)}</span>
                            <span className="text-slate-500">TARGET: <strong className="text-slate-900 tabular-nums">{format(goal.target_amount)}</strong></span>
                        </div>
                    </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
                    <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                        <span>{goal.days_remaining !== null ? `${goal.days_remaining} DAYS LEFT` : 'NO DEADLINE'}</span>
                    </span>

                    {goal.status === 'active' ? (
                        <button
                            onClick={() => openDepositModal(goal)}
                            className="px-3 py-1 bg-slate-900 text-white font-mono text-xs font-bold uppercase hover:bg-slate-800 transition-colors cursor-pointer"
                            aria-label={`Deposit into ${goal.name}`}
                        >
                            + Deposit Funds
                        </button>
                    ) : (
                        <StatusPill
                            variant={goal.status === 'completed' ? 'success' : 'warning'}
                        >
                            {goal.status}
                        </StatusPill>
                    )}
                </div>
            </div>
        );
    };

    return (
        <AppLayout header="Savings & Goals">
            <Head title="Savings & Goals" />

            <div className="space-y-6 font-sans">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">WEALTH MILESTONES</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Savings & Goals</h2>
                    </div>
                    <PrimaryButton onClick={openCreateModal} className="w-full sm:w-auto justify-center">
                        <Plus className="h-4 w-4 mr-1" />
                        <span>Create Goal</span>
                    </PrimaryButton>
                </div>

                {isLimitReached && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 font-semibold uppercase tracking-wider text-[10px]">
                                Limit Reached
                            </span>
                            <span className="text-slate-800 font-medium">
                                You have used {goals.length} of {maxGoals} allowed savings goals on your current {subscription?.plan_name || 'Free'} plan.
                            </span>
                        </div>
                        <span className="text-slate-600 text-[11px]">
                            Upgrade to Pro for unlimited savings goals.
                        </span>
                    </div>
                )}

                {/* 4-KPI Top Summary Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Total Targets</span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {format(totalTargetSum)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Total Saved</span>
                        <p className="text-xl sm:text-3xl font-bold text-emerald-700 tabular-nums truncate">
                            {format(totalSavedSum)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Remaining Balance</span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {format(totalRemainingSum)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Overall Progress</span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {overallPercent}%
                        </p>
                    </div>
                </div>

                {/* Status Filter Tab Bar */}
                <div className="border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs scrollbar-none flex-nowrap">
                        {[
                            { key: 'all', label: `All (${statusCounts.all})` },
                            { key: 'active', label: `Active (${statusCounts.active})` },
                            { key: 'completed', label: `Completed (${statusCounts.completed})` },
                            { key: 'paused', label: `Paused (${statusCounts.paused})` },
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

                {/* DataView Reusable Table & Grid Component */}
                <DataView<Goal>
                    data={filteredGoals}
                    columns={columns}
                    cardRenderer={renderGoalCard}
                    keyExtractor={(goal) => goal.id}
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search goals..."
                    emptyMessage="No records found matching your criteria."
                    defaultView="list"
                />

                {/* Quick Deposit Modal */}
                <Modal show={isDepositModalOpen} onClose={closeDepositModal} maxWidth="md">
                    <form onSubmit={handleDepositSubmit} className="p-6 space-y-5 bg-white font-sans">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                            <div>
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">SAVINGS ALLOCATION</span>
                                <h3 className="font-serif text-xl font-bold text-slate-900">Add Deposit to Goal</h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeDepositModal}
                                aria-label="Close deposit modal"
                                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {depositGoal && (
                            <div className="border border-slate-200 bg-background p-3 space-y-1 font-mono text-xs">
                                <p className="font-bold text-slate-900">{depositGoal.name}</p>
                                <div className="flex items-center justify-between text-slate-500 text-[11px]">
                                    <span>Saved: {format(depositGoal.current_amount)}</span>
                                    <span>Target: {format(depositGoal.target_amount)}</span>
                                </div>
                            </div>
                        )}

                        <div>
                            <InputLabel htmlFor="deposit_amount" value={`Deposit Amount (${currency})`} />
                            <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                <span className="text-xl font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                <input
                                    id="deposit_amount"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    className="w-full bg-transparent text-xl font-mono font-bold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                    value={depositForm.data.amount}
                                    onChange={(e) => depositForm.setData('amount', e.target.value)}
                                    placeholder="5000"
                                    required
                                    autoFocus
                                />
                            </div>
                            <InputError message={depositForm.errors.amount} className="mt-1.5" />
                        </div>

                        <div>
                            <InputLabel htmlFor="deposit_account" value="Funding Account" />
                            <select
                                id="deposit_account"
                                className="form-select"
                                value={depositForm.data.account_id}
                                onChange={(e) => depositForm.setData('account_id', e.target.value)}
                                required
                            >
                                <option value="">Select account…</option>
                                {accounts.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name} ({format(a.balance)})
                                    </option>
                                ))}
                            </select>
                            <InputError message={depositForm.errors.account_id} className="mt-1.5" />
                            <p className="mt-1 text-[11px] font-mono text-slate-500">Deposit is deducted from this account and recorded in the ledger.</p>
                        </div>

                        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2 font-mono text-xs">
                            <SecondaryButton
                                type="button"
                                onClick={closeDepositModal}
                            >
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton
                                type="submit"
                                disabled={depositForm.processing}
                            >
                                Confirm Deposit
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Create / Edit Goal Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">MILESTONE</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">
                                    {editingGoal ? 'Edit Savings Goal' : 'Create Savings Goal'}
                                </h2>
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

                        {!editingGoal && isLimitReached && (
                            <div className="p-3 bg-rose-50 border border-rose-300 text-rose-900 text-xs font-mono font-bold">
                                ⚠ Plan Limit Reached: Your {subscription?.plan_name || 'Free'} plan allows up to {maxGoals} goals ({goals.length}/{maxGoals} used). Please upgrade to Pro to create more goals.
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="name" value="Goal Name" />
                                <TextInput
                                    id="name"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Emergency Reserve Fund, Car Purchase"
                                    required
                                />
                                <InputError message={errors.name} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="target_amount" value={`Target Goal Amount (${currency})`} />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                    <input
                                        id="target_amount"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-xl font-mono font-bold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                        value={data.target_amount}
                                        onChange={(e) => setData('target_amount', e.target.value)}
                                        placeholder="50000"
                                        required
                                    />
                                </div>
                                <InputError message={errors.target_amount} className="mt-1.5" />
                            </div>

                            {editingGoal ? (
                            <div>
                                <InputLabel htmlFor="current_amount" value={`Current Saved Amount (${currency})`} />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                    <input
                                        id="current_amount"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-xl font-mono font-bold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                        value={data.current_amount}
                                        onChange={(e) => setData('current_amount', e.target.value)}
                                        placeholder="0.00"
                                    />
                                </div>
                                <InputError message={errors.current_amount} className="mt-1.5" />
                            </div>
                            ) : null}

                            <div>
                                <InputLabel htmlFor="target_date" value="Target Completion Date" />
                                <DatePicker
                                    value={data.target_date}
                                    onChange={(val) => setData('target_date', val)}
                                    placeholder="Select Target Date"
                                    className="w-full mt-1"
                                />
                                <InputError message={errors.target_date} className="mt-1.5" />
                            </div>

                            {editingGoal ? (
                            <div>
                                <InputLabel htmlFor="status" value="Status" />
                                <select
                                    id="status"
                                    className="form-select"
                                    value={data.status}
                                    onChange={(e) => setData('status', e.target.value as any)}
                                >
                                    <option value="active">Active Goal</option>
                                    <option value="completed">Completed</option>
                                    <option value="paused">Paused</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                                <InputError message={errors.status} className="mt-1.5" />
                            </div>
                            ) : null}

                            <div>
                                <InputLabel htmlFor="priority" value="Priority" />
                                <select
                                    id="priority"
                                    className="form-select"
                                    value={data.priority}
                                    onChange={(e) => setData('priority', e.target.value as any)}
                                >
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                </select>
                                <InputError message={errors.priority} className="mt-1.5" />
                            </div>

                            <div className="md:col-span-2">
                                <InputLabel htmlFor="description" value="Description (Optional)" />
                                <TextInput
                                    id="description"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="What are you saving for?"
                                />
                                <InputError message={errors.description} className="mt-1.5" />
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
                                disabled={processing}
                            >
                                {editingGoal ? 'Save Changes' : 'Create Goal'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>
                <ConfirmDialog
                    isOpen={!!goalToDelete}
                    onClose={() => setGoalToDelete(null)}
                    onConfirm={() => goalToDelete && destroy(route('goals.destroy', goalToDelete.id))}
                    title="Delete Goal"
                    message={goalToDelete ? `Are you sure you want to delete "${goalToDelete.name}"?` : ''}
                    confirmLabel="Delete Goal"
                />
            </div>
        </AppLayout>
    );
}
