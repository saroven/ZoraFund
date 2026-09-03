import AppLayout from '@/Layouts/AppLayout';
import { Head, useForm, router } from '@inertiajs/react';
import { Plus, Target, CheckCircle2, Clock, Edit2, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';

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
        color: '#4f46e5',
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
            color: goal.color || '#4f46e5',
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

    return (
        <AppLayout header="Savings & Financial Goals">
            <Head title="Financial Goals" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Savings & Target Goals</h2>
                        <p className="text-xs text-slate-500 mt-0.5">Track your progress towards short-term and long-term financial milestones</p>
                    </div>
                    <button
                        onClick={openCreateModal}
                        className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs self-start sm:self-auto"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Create New Goal</span>
                    </button>
                </div>

                {/* Overall Goals Progress Ring Banner */}
                <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-xl">
                        <div className="flex items-center gap-2">
                            <span className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-300">
                                <Target className="h-4 w-4" />
                            </span>
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Overall Target Progress</span>
                        </div>
                        <h3 className="text-3xl font-extrabold tabular-nums font-sans text-emerald-400">
                            {Math.round(summary?.overall_progress || 0)}% Completed
                        </h3>
                        <p className="text-xs text-slate-300">
                            Saved <strong className="text-white tabular-nums font-sans">{formatCurrency(summary?.total_saved || 0)}</strong> of <strong className="text-white tabular-nums font-sans">{formatCurrency(summary?.total_target || 0)}</strong> total target across {summary?.active || 0} active goals.
                        </p>
                    </div>

                    <div className="flex items-center gap-4 bg-slate-800/80 p-4 rounded-2xl border border-slate-700/60">
                        <div className="text-center px-3">
                            <p className="text-xl font-bold text-white tabular-nums font-sans">{summary?.active || 0}</p>
                            <p className="text-[10px] text-slate-400 uppercase font-semibold">Active</p>
                        </div>
                        <div className="h-8 w-px bg-slate-700" />
                        <div className="text-center px-3">
                            <p className="text-xl font-bold text-emerald-400 tabular-nums font-sans">{summary?.completed || 0}</p>
                            <p className="text-[10px] text-slate-400 uppercase font-semibold">Completed</p>
                        </div>
                    </div>
                </div>

                {/* Goals Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {goals.map((goal) => {
                        const progress = Math.min(100, Math.round(goal.progress_percentage || 0));

                        return (
                            <div
                                key={goal.id}
                                className="group bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between space-y-4 hover:border-indigo-300 hover:shadow-md transition-all duration-200"
                            >
                                <div>
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <h4 className="font-bold text-slate-900 text-base group-hover:text-indigo-600 transition-colors">{goal.name}</h4>
                                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{goal.description || 'Target savings milestone'}</p>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${
                                                goal.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                                            }`}>
                                                {goal.status}
                                            </span>

                                            <button
                                                onClick={() => openEditModal(goal)}
                                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                                title="Edit Goal"
                                            >
                                                <Edit2 className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteGoal(goal)}
                                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                title="Delete Goal"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="space-y-2 my-4">
                                        <div className="flex items-center justify-between text-xs font-semibold">
                                            <span className="text-slate-500">Progress</span>
                                            <span className="text-indigo-600 font-bold tabular-nums font-sans">{progress}%</span>
                                        </div>

                                        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                                            <div
                                                className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>

                                        <div className="flex items-center justify-between text-xs pt-1">
                                            <span className="font-bold text-slate-900 tabular-nums font-sans">{formatCurrency(goal.current_amount)}</span>
                                            <span className="text-slate-500 text-[11px]">Target: <strong className="text-slate-700 tabular-nums font-sans">{formatCurrency(goal.target_amount)}</strong></span>
                                        </div>
                                    </div>
                                </div>

                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                                    <span className="flex items-center gap-1">
                                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                                        <span>{goal.days_remaining ? `${goal.days_remaining} days left` : 'No deadline'}</span>
                                    </span>
                                    <span className="font-semibold text-emerald-600 flex items-center gap-1">
                                        <CheckCircle2 className="h-3.5 w-3.5" /> On Track
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Create / Edit Goal Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                                    {editingGoal ? 'Edit Savings Goal' : 'Create New Savings Goal'}
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">Define target milestone amounts and target completion dates</p>
                            </div>
                            <button type="button" onClick={closeModal} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors">
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Goal Name */}
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="name" value="Goal Name" />
                                <TextInput
                                    id="name"
                                    type="text"
                                    className="w-full"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Emergency Reserve Fund, Car Purchase, Vacation"
                                    required
                                    autoFocus
                                />
                                <InputError message={errors.name} className="mt-1.5" />
                            </div>

                            {/* Target Amount */}
                            <div>
                                <InputLabel htmlFor="target_amount" value="Target Goal Amount (BDT)" />
                                <div className="relative flex items-center bg-slate-50/80 border border-slate-200 rounded-2xl px-4 py-2 focus-within:bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all shadow-2xs">
                                    <span className="text-xl font-bold text-slate-400 mr-2">৳</span>
                                    <input
                                        id="target_amount"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-xl font-black tabular-nums font-sans text-slate-900 border-none outline-none focus:ring-0 p-0"
                                        value={data.target_amount}
                                        onChange={(e) => setData('target_amount', e.target.value)}
                                        placeholder="50000"
                                        required
                                    />
                                </div>
                                <InputError message={errors.target_amount} className="mt-1.5" />
                            </div>

                            {/* Current Amount */}
                            <div>
                                <InputLabel htmlFor="current_amount" value="Current Saved Amount (BDT)" />
                                <div className="relative flex items-center bg-slate-50/80 border border-slate-200 rounded-2xl px-4 py-2 focus-within:bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all shadow-2xs">
                                    <span className="text-xl font-bold text-slate-400 mr-2">৳</span>
                                    <input
                                        id="current_amount"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-xl font-black tabular-nums font-sans text-slate-900 border-none outline-none focus:ring-0 p-0"
                                        value={data.current_amount}
                                        onChange={(e) => setData('current_amount', e.target.value)}
                                        placeholder="0.00"
                                    />
                                </div>
                                <InputError message={errors.current_amount} className="mt-1.5" />
                            </div>

                            {/* Target Completion Date */}
                            <div>
                                <InputLabel htmlFor="target_date" value="Target Completion Date" />
                                <TextInput
                                    id="target_date"
                                    type="date"
                                    className="w-full cursor-pointer"
                                    value={data.target_date}
                                    onChange={(e) => setData('target_date', e.target.value)}
                                    onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                                />
                                <InputError message={errors.target_date} className="mt-1.5" />
                            </div>

                            {/* Status */}
                            <div>
                                <InputLabel htmlFor="status" value="Status" />
                                <select
                                    id="status"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none cursor-pointer"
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

                            {/* Description */}
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="description" value="Description / Notes" />
                                <textarea
                                    id="description"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none shadow-2xs"
                                    rows={2}
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="Purpose of this target..."
                                />
                                <InputError message={errors.description} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                            <SecondaryButton onClick={closeModal} type="button">
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton disabled={processing}>
                                {editingGoal ? 'Save Goal Changes' : 'Create Goal'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
