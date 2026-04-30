import AppLayout from '@/Layouts/AppLayout';
import { Head, useForm } from '@inertiajs/react';
import { Plus, Target, Calendar, TrendingUp, MoreVertical, Trash2, Edit2, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { useState } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import DangerButton from '@/Components/DangerButton';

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

export default function Index({ goals, summary }: Props) {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(value);
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return 'No target date';
        return new Date(dateString).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        });
    };

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'active': return 'bg-blue-500';
            case 'completed': return 'bg-green-500';
            case 'paused': return 'bg-amber-500';
            case 'cancelled': return 'bg-slate-400';
            default: return 'bg-slate-500';
        }
    };

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        name: '',
        description: '',
        target_amount: '',
        current_amount: '0',
        target_date: '',
        priority: 'medium',
        color: '#3b82f6',
        icon: '🎯',
    });

    const openCreateModal = () => {
        reset();
        clearErrors();
        setIsCreateModalOpen(true);
    };

    const openEditModal = (goal: Goal) => {
        setEditingGoal(goal);
        setData({
            name: goal.name,
            description: goal.description || '',
            target_amount: goal.target_amount.toString(),
            current_amount: goal.current_amount.toString(),
            target_date: goal.target_date ? goal.target_date.split('T')[0] : '',
            priority: goal.priority,
            color: goal.color || '#3b82f6',
            icon: goal.icon || '🎯',
        });
        clearErrors();
    };

    const closeModals = () => {
        setIsCreateModalOpen(false);
        setEditingGoal(null);
        reset();
    };

    const submitCreate = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('goals.store'), {
            onSuccess: () => closeModals(),
        });
    };

    const submitEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingGoal) return;
        put(route('goals.update', editingGoal.id), {
            onSuccess: () => closeModals(),
        });
    };

    const deleteGoal = (goal: Goal) => {
        if (confirm('Are you sure you want to delete this goal?')) {
            destroy(route('goals.destroy', goal.id));
        }
    };

    return (
        <AppLayout header="Financial Goals">
            <Head title="Financial Goals" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Savings Goals</h2>
                    <p className="text-slate-500">Track your progress towards your financial dreams</p>
                </div>
                <button 
                    onClick={openCreateModal}
                    className="btn btn-primary gap-2"
                >
                    <Plus className="h-5 w-5" />
                    New Goal
                </button>
            </div>

            {/* Summary Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                <div className="card p-6">
                    <p className="text-sm font-medium text-slate-500 uppercase">Active Goals</p>
                    <h3 className="text-2xl font-bold text-slate-900 mt-1">{summary.active}</h3>
                    <div className="mt-2 flex items-center text-xs text-slate-400">
                        <span>Total: {summary.total}</span>
                    </div>
                </div>
                <div className="card p-6">
                    <p className="text-sm font-medium text-slate-500 uppercase">Total Target</p>
                    <h3 className="text-2xl font-bold text-slate-900 mt-1">{formatCurrency(summary.total_target)}</h3>
                </div>
                <div className="card p-6">
                    <p className="text-sm font-medium text-slate-500 uppercase">Total Saved</p>
                    <h3 className="text-2xl font-bold text-green-600 mt-1">{formatCurrency(summary.total_saved)}</h3>
                </div>
                <div className="card p-6">
                    <p className="text-sm font-medium text-slate-500 uppercase">Overall Progress</p>
                    <h3 className="text-2xl font-bold text-primary mt-1">{Math.round(summary.overall_progress)}%</h3>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3">
                        <div 
                            className="bg-primary h-full rounded-full" 
                            style={{ width: `${summary.overall_progress}%` }}
                        />
                    </div>
                </div>
            </div>

            {/* Goals List */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {goals.length === 0 ? (
                    <div className="lg:col-span-2 card p-12 text-center">
                        <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Target className="h-8 w-8 text-slate-300" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">No goals set yet</h3>
                        <p className="text-slate-500 mt-1">Start by creating your first financial goal.</p>
                        <button 
                            onClick={openCreateModal}
                            className="mt-6 btn btn-outline btn-sm mx-auto"
                        >
                            Add Goal
                        </button>
                    </div>
                ) : (
                    goals.map((goal) => (
                        <div key={goal.id} className="card p-6 hover:shadow-lg transition-shadow duration-300">
                            <div className="flex items-start justify-between">
                                <div className="flex items-center gap-4">
                                    <div 
                                        className="h-12 w-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-slate-100"
                                        style={{ backgroundColor: `${goal.color || '#3b82f6'}15` }}
                                    >
                                        {goal.icon || '🎯'}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h4 className="font-bold text-slate-900">{goal.name}</h4>
                                            <span className={`h-2 w-2 rounded-full ${getStatusColor(goal.status)}`} />
                                        </div>
                                        <div className="flex items-center gap-3 mt-1">
                                            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 uppercase">
                                                {goal.priority}
                                            </span>
                                            {goal.is_overdue && (
                                                <span className="flex items-center gap-1 text-xs font-bold text-red-500">
                                                    <AlertCircle className="h-3 w-3" />
                                                    Overdue
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <button 
                                        onClick={() => openEditModal(goal)}
                                        className="p-2 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-colors"
                                    >
                                        <Edit2 className="h-4 w-4" />
                                    </button>
                                    <button 
                                        onClick={() => deleteGoal(goal)}
                                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </div>
                            </div>

                            <p className="mt-4 text-sm text-slate-500 line-clamp-2 min-h-[2.5rem]">
                                {goal.description || 'No description provided.'}
                            </p>

                            <div className="mt-6">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Progress</span>
                                    <span className="text-sm font-bold text-slate-900">{goal.progress_percentage}%</span>
                                </div>
                                <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                                    <div 
                                        className="h-full rounded-full transition-all duration-1000"
                                        style={{ 
                                            width: `${goal.progress_percentage}%`,
                                            backgroundColor: goal.color || '#3b82f6'
                                        }}
                                    />
                                </div>
                                <div className="flex items-center justify-between mt-3">
                                    <div className="text-xs">
                                        <span className="font-bold text-slate-900">{formatCurrency(goal.current_amount)}</span>
                                        <span className="text-slate-400"> of {formatCurrency(goal.target_amount)}</span>
                                    </div>
                                    <div className="text-xs font-medium text-slate-500 flex items-center gap-1">
                                        <Clock className="h-3 w-3" />
                                        {goal.days_remaining !== null ? `${goal.days_remaining} days left` : 'No deadline'}
                                    </div>
                                </div>
                            </div>

                            <div className="mt-6 pt-6 border-t border-slate-50 flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="flex flex-col">
                                        <span className="text-[10px] text-slate-400 uppercase font-bold">Target Date</span>
                                        <span className="text-xs font-bold text-slate-700">{formatDate(goal.target_date)}</span>
                                    </div>
                                    <div className="flex flex-col border-l border-slate-100 pl-4">
                                        <span className="text-[10px] text-slate-400 uppercase font-bold">Status</span>
                                        <span className="text-xs font-bold capitalize text-slate-700">{goal.status}</span>
                                    </div>
                                </div>
                                <div className={`flex items-center gap-1 text-xs font-bold ${goal.is_on_track ? 'text-green-600' : 'text-amber-600'}`}>
                                    {goal.is_on_track ? <TrendingUp className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                                    {goal.is_on_track ? 'On Track' : 'Behind Schedule'}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Create/Edit Modal */}
            <Modal show={isCreateModalOpen || !!editingGoal} onClose={closeModals} maxWidth="2xl">
                <form onSubmit={editingGoal ? submitEdit : submitCreate} className="p-8">
                    <h2 className="text-2xl font-bold text-slate-900 mb-6">
                        {editingGoal ? 'Edit Goal' : 'Create New Goal'}
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <InputLabel htmlFor="name" value="Goal Name" />
                            <TextInput
                                id="name"
                                type="text"
                                className="mt-1 block w-full"
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                required
                                isFocused
                                placeholder="e.g. New Car, Emergency Fund"
                            />
                            <InputError message={errors.name} className="mt-2" />
                        </div>

                        <div className="md:col-span-2">
                            <InputLabel htmlFor="description" value="Description" />
                            <textarea
                                id="description"
                                className="mt-1 block w-full rounded-xl border-slate-200 focus:border-primary focus:ring-primary shadow-sm"
                                rows={3}
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                placeholder="What is this goal for?"
                            />
                            <InputError message={errors.description} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="target_amount" value="Target Amount (BDT)" />
                            <TextInput
                                id="target_amount"
                                type="number"
                                className="mt-1 block w-full"
                                value={data.target_amount}
                                onChange={(e) => setData('target_amount', e.target.value)}
                                required
                            />
                            <InputError message={errors.target_amount} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="current_amount" value="Starting Balance (BDT)" />
                            <TextInput
                                id="current_amount"
                                type="number"
                                className="mt-1 block w-full"
                                value={data.current_amount}
                                onChange={(e) => setData('current_amount', e.target.value)}
                            />
                            <InputError message={errors.current_amount} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="target_date" value="Target Date" />
                            <TextInput
                                id="target_date"
                                type="date"
                                className="mt-1 block w-full"
                                value={data.target_date}
                                onChange={(e) => setData('target_date', e.target.value)}
                            />
                            <InputError message={errors.target_date} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="priority" value="Priority" />
                            <select
                                id="priority"
                                className="mt-1 block w-full rounded-xl border-slate-200 focus:border-primary focus:ring-primary shadow-sm"
                                value={data.priority}
                                onChange={(e) => setData('priority', e.target.value as any)}
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                            <InputError message={errors.priority} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="color" value="Color" />
                            <div className="flex items-center gap-3 mt-1">
                                <input
                                    type="color"
                                    id="color"
                                    className="h-10 w-20 rounded-lg border-slate-200 cursor-pointer"
                                    value={data.color}
                                    onChange={(e) => setData('color', e.target.value)}
                                />
                                <TextInput
                                    type="text"
                                    className="flex-1"
                                    value={data.color}
                                    onChange={(e) => setData('color', e.target.value)}
                                />
                            </div>
                            <InputError message={errors.color} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="icon" value="Icon (Emoji)" />
                            <TextInput
                                id="icon"
                                type="text"
                                className="mt-1 block w-full"
                                value={data.icon}
                                onChange={(e) => setData('icon', e.target.value)}
                                placeholder="🎯, 🏠, 🚗, ✈️"
                            />
                            <InputError message={errors.icon} className="mt-2" />
                        </div>
                    </div>

                    <div className="mt-8 flex items-center justify-end gap-3">
                        <SecondaryButton onClick={closeModals} type="button">
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton disabled={processing}>
                            {editingGoal ? 'Update Goal' : 'Create Goal'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
