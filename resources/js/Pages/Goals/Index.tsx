import AppLayout from '@/Layouts/AppLayout';
import { Head, useForm } from '@inertiajs/react';
import { Plus, Clock, Edit2, Trash2, X } from 'lucide-react';
import { useState, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import DataView, { Column } from '@/Components/DataView';
import DatePicker from '@/Components/DatePicker';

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
    color: string | null;
    icon: string | null;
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
}

export default function Index({ goals = [], summary }: Props) {
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedStatus, setSelectedStatus] = useState<string>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(value);
    };

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        name: '',
        description: '',
        target_amount: '',
        current_amount: '0',
        target_date: '',
        priority: 'medium',
        status: 'active',
        color: '#0f172a',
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
            color: goal.color || '#0f172a',
        });
        clearErrors();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingGoal(null);
        reset();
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

    const handleDeleteGoal = (goal: Goal) => {
        if (confirm(`Are you sure you want to delete "${goal.name}"?`)) {
            destroy(route('goals.destroy', goal.id));
        }
    };

    const filteredGoals = useMemo(() => {
        return goals.filter((g) => {
            const matchesSearch =
                g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (g.description && g.description.toLowerCase().includes(searchQuery.toLowerCase()));
            const matchesStatus = selectedStatus === 'all' || g.status === selectedStatus;
            return matchesSearch && matchesStatus;
        });
    }, [goals, searchQuery, selectedStatus]);

    // DataView Table Columns
    const columns: Column<Goal>[] = [
        {
            key: 'name',
            header: 'Goal Name',
            render: (goal) => (
                <div>
                    <h4 className="font-serif font-bold text-slate-900 text-sm">{goal.name}</h4>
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
                            <span className="text-slate-500 tabular-nums">{formatCurrency(goal.current_amount)}</span>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 border border-slate-300">
                            <div className="bg-slate-900 h-full transition-all duration-300" style={{ width: `${progress}%` }} />
                        </div>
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
                    {formatCurrency(goal.target_amount)}
                </span>
            )
        },
        {
            key: 'status',
            header: 'Status',
            render: (goal) => (
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 border uppercase ${
                    goal.status === 'completed'
                        ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                        : goal.status === 'paused'
                        ? 'border-amber-600 bg-amber-50 text-amber-900'
                        : 'border-slate-300 bg-[#FBFBFA] text-slate-900'
                }`}>
                    {goal.status}
                </span>
            )
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (goal) => (
                <div className="flex items-center justify-end gap-1">
                    <button
                        onClick={() => openEditModal(goal)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Edit Goal"
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                        onClick={() => handleDeleteGoal(goal)}
                        className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                        title="Delete Goal"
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
            <div className="border-2 border-slate-900 bg-white p-6 space-y-6 flex flex-col justify-between h-full">
                <div>
                    <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                        <div>
                            <h4 className="font-serif font-bold text-slate-900 text-lg">{goal.name}</h4>
                            <p className="text-xs font-sans text-slate-500 mt-0.5">{goal.description || 'Target savings milestone'}</p>
                        </div>
                        <div className="flex items-center gap-1">
                            <button
                                onClick={() => openEditModal(goal)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                title="Edit Goal"
                            >
                                <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                                onClick={() => handleDeleteGoal(goal)}
                                className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                title="Delete Goal"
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

                        <div className="w-full bg-slate-200 h-2 border border-slate-300">
                            <div
                                className="bg-slate-900 h-full transition-all duration-500"
                                style={{ width: `${progress}%` }}
                            />
                        </div>

                        <div className="flex items-center justify-between text-xs font-mono pt-1">
                            <span className="font-bold text-slate-900 tabular-nums">{formatCurrency(goal.current_amount)}</span>
                            <span className="text-slate-500">TARGET: <strong className="text-slate-900 tabular-nums">{formatCurrency(goal.target_amount)}</strong></span>
                        </div>
                    </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs font-mono text-slate-500">
                    <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-500" />
                        <span>{goal.days_remaining ? `${goal.days_remaining} DAYS LEFT` : 'NO DEADLINE'}</span>
                    </span>
                    <span className="font-bold text-emerald-800 uppercase">
                        ON TRACK
                    </span>
                </div>
            </div>
        );
    };

    return (
        <AppLayout header="Savings & Financial Goals">
            <Head title="Financial Goals" />

            <div className="space-y-6 font-sans">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">WEALTH MILESTONES</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Savings & Target Goals</h2>
                    </div>
                    <button
                        onClick={openCreateModal}
                        className="px-5 py-3 bg-slate-900 text-white text-xs font-mono font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Create New Goal</span>
                    </button>
                </div>

                {/* Overall Goals Progress Banner */}
                <div className="border-2 border-slate-900 bg-white p-5 sm:p-8 space-y-4 sm:space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center">
                        <div className="md:col-span-7 space-y-2">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                CUMULATIVE TARGET PROGRESS
                            </span>
                            <div className="text-3xl sm:text-5xl font-mono font-bold text-slate-900 tabular-nums flex flex-wrap items-baseline gap-2">
                                <span>{Math.round(summary?.overall_progress || 0)}%</span>
                                <span className="text-2xl sm:text-4xl font-serif text-slate-700 font-normal">Completed</span>
                            </div>
                            <p className="text-xs font-sans text-slate-600 leading-relaxed">
                                Saved <strong className="text-slate-900 font-mono">{formatCurrency(summary?.total_saved || 0)}</strong> of <strong className="text-slate-900 font-mono">{formatCurrency(summary?.total_target || 0)}</strong> across {summary?.active || 0} active goals.
                            </p>
                        </div>

                        <div className="md:col-span-5 flex items-center justify-around border-t md:border-t-0 md:border-l-2 border-slate-200 pt-4 md:pt-0 md:pl-8 font-mono text-xs">
                            <div className="text-center">
                                <span className="text-xl sm:text-2xl font-bold text-slate-900 block">{summary?.active || 0}</span>
                                <span className="text-slate-500 uppercase block mt-0.5">Active</span>
                            </div>
                            <div className="h-8 w-px bg-slate-300" />
                            <div className="text-center">
                                <span className="text-xl sm:text-2xl font-bold text-emerald-800 block">{summary?.completed || 0}</span>
                                <span className="text-slate-500 uppercase block mt-0.5">Completed</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* DataView Reusable Table & Grid Component */}
                <DataView<Goal>
                    data={filteredGoals}
                    columns={columns}
                    cardRenderer={renderGoalCard}
                    keyExtractor={(goal) => goal.id}
                    subtitle="MILESTONE ARCHITECTURE"
                    title="Financial Savings Goals"
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search goal name or milestone..."
                    emptyMessage="No savings goals match your search query."
                    defaultView="card"
                    headerActions={
                        <div className="grid grid-cols-4 sm:flex sm:items-center border border-slate-900 text-xs font-mono w-full sm:w-auto">
                            {['all', 'active', 'completed', 'paused'].map((status) => (
                                <button
                                    key={status}
                                    onClick={() => setSelectedStatus(status)}
                                    className={`px-2 sm:px-3 py-2 uppercase font-bold text-center text-[10px] sm:text-xs transition-colors cursor-pointer ${
                                        selectedStatus === status
                                            ? 'bg-slate-900 text-white'
                                            : 'bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                    }
                />

                {/* Create / Edit Goal Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">MILESTONE</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">
                                    {editingGoal ? 'Edit Savings Goal' : 'Create New Savings Goal'}
                                </h2>
                            </div>
                            <button type="button" onClick={closeModal} className="p-1 text-slate-500 hover:text-slate-900">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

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
                                <InputLabel htmlFor="target_amount" value="Target Goal Amount (BDT)" />
                                <div className="flex items-center border border-slate-300 bg-[#FBFBFA] px-4 py-2 mt-1">
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">৳</span>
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

                            <div>
                                <InputLabel htmlFor="current_amount" value="Current Saved Amount (BDT)" />
                                <div className="flex items-center border border-slate-300 bg-[#FBFBFA] px-4 py-2 mt-1">
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">৳</span>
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

                            <div>
                                <InputLabel htmlFor="status" value="Status" />
                                <select
                                    id="status"
                                    className="w-full mt-1 border border-slate-300 bg-[#FBFBFA] px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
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
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <button
                                type="button"
                                onClick={closeModal}
                                className="px-4 py-2 border border-slate-300 text-slate-700 uppercase font-bold hover:border-slate-900 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={processing}
                                className="px-5 py-2 bg-slate-900 text-white uppercase font-bold hover:bg-slate-800 transition-colors"
                            >
                                {editingGoal ? 'Save Goal Changes' : 'Create Goal'}
                            </button>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
