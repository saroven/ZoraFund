import { useForm, router, usePage } from '@inertiajs/react';
import { useState, useMemo, useEffect } from 'react';
import { X, Trash2, Tag, Plus } from 'lucide-react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';

export interface Category {
    id: string;
    name: string;
    type: string;
    color?: string | null;
    is_system?: boolean;
}

interface CategoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    customCategories?: Category[];
    defaultType?: 'expense' | 'income' | 'transfer';
    restrictType?: 'expense' | 'income' | 'transfer';
    onCategoryCreated?: (categoryName: string, category?: Category) => void;
}

const COLOR_PRESETS = [
    '#0f172a', // Slate (neutral)
    '#e11d48', // Rose
    '#d97706', // Amber
    '#059669', // Emerald
    '#2563eb', // Blue
    '#7c3aed', // Purple
    '#0891b2', // Cyan
    '#db2777', // Pink
];

export default function CategoryModal({
    isOpen,
    onClose,
    customCategories: propCustomCategories,
    defaultType = 'expense',
    restrictType,
    onCategoryCreated,
}: CategoryModalProps) {
    const pageProps = usePage().props as any;
    const customCategories: Category[] =
        propCustomCategories || pageProps.customCategories || [];

    const effectiveDefaultType = defaultType || 'expense';
    const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');

    const form = useForm({
        name: '',
        type: (restrictType || effectiveDefaultType) as 'expense' | 'income' | 'transfer',
        color: '#0f172a',
    });

    // Synchronize form type & filter whenever modal opens or defaults change
    useEffect(() => {
        if (isOpen) {
            const initialType = (restrictType || effectiveDefaultType) as 'expense' | 'income' | 'transfer';
            form.setData({
                name: '',
                type: initialType,
                color: '#0f172a',
            });
            form.clearErrors();
            setTypeFilter(restrictType || 'all');
        }
    }, [isOpen, defaultType, restrictType]);

    const filteredCategories = useMemo(() => {
        if (restrictType) {
            return customCategories.filter((c) => {
                if (restrictType === 'income') return c.type === 'income' || c.type === 'credit';
                if (restrictType === 'transfer') return c.type === 'transfer';
                return c.type === 'expense' || c.type === 'debit';
            });
        }
        if (typeFilter === 'all') return customCategories;
        return customCategories.filter((c) => {
            if (typeFilter === 'income') return c.type === 'income' || c.type === 'credit';
            if (typeFilter === 'transfer') return c.type === 'transfer';
            return c.type === 'expense' || c.type === 'debit';
        });
    }, [customCategories, typeFilter, restrictType]);

    const counts = useMemo(() => {
        let expense = 0;
        let income = 0;
        let transfer = 0;
        customCategories.forEach((c) => {
            if (c.type === 'income' || c.type === 'credit') {
                income++;
            } else if (c.type === 'transfer') {
                transfer++;
            } else {
                expense++;
            }
        });
        return { all: customCategories.length, expense, income, transfer };
    }, [customCategories]);

    const submitCategory = (e: React.FormEvent) => {
        e.preventDefault();
        const createdName = form.data.name;
        form.post(route('categories.store'), {
            preserveScroll: true,
            onSuccess: (page) => {
                form.reset('name');
                form.setData('color', '#0f172a');
                const allCategories: Category[] =
                    (page.props as any)?.categories ||
                    (page.props as any)?.customCategories ||
                    customCategories ||
                    [];
                const createdCat = allCategories.find(
                    (c) => c.name.toLowerCase() === createdName.trim().toLowerCase()
                );
                if (onCategoryCreated) {
                    onCategoryCreated(createdName, createdCat);
                    onClose();
                }
            },
        });
    };

    const deleteCategory = (id: string, name: string) => {
        if (
            confirm(
                `Delete "${name}"? Existing transactions and records using it will become Uncategorized.`
            )
        ) {
            router.delete(route('categories.destroy', id), {
                preserveScroll: true,
            });
        }
    };

    return (
        <Modal show={isOpen} onClose={onClose} maxWidth="lg">
            <div className="p-6 sm:p-8 space-y-6 bg-white font-sans">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                            TAXONOMY MANAGEMENT
                        </span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900 flex items-center gap-2">
                            <Tag className="h-5 w-5 text-slate-900" />
                            <span>Custom Categories</span>
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                        aria-label="Close categories modal"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Custom Categories List with Segmented Type Tabs */}
                <div className="space-y-2.5 font-mono text-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                            Your Custom Categories ({filteredCategories.length})
                        </span>
                        <span className="text-[10px] text-slate-600 font-mono">
                            {counts.all} Total
                        </span>
                    </div>

                    {/* Segmented Filter Controls - 4-Column Grid (Zero Scroll) */}
                    {!restrictType && (
                        <div className="grid grid-cols-4 border border-slate-900 bg-white text-center text-[10px] sm:text-[11px] font-mono select-none">
                            <button
                                type="button"
                                onClick={() => setTypeFilter('all')}
                                className={`py-1.5 font-bold uppercase transition-colors cursor-pointer border-r border-slate-900 truncate px-1 ${
                                    typeFilter === 'all'
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                All ({counts.all})
                            </button>
                            <button
                                type="button"
                                onClick={() => setTypeFilter('expense')}
                                className={`py-1.5 font-bold uppercase transition-colors cursor-pointer border-r border-slate-900 truncate px-1 ${
                                    typeFilter === 'expense'
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                Expense ({counts.expense})
                            </button>
                            <button
                                type="button"
                                onClick={() => setTypeFilter('income')}
                                className={`py-1.5 font-bold uppercase transition-colors cursor-pointer border-r border-slate-900 truncate px-1 ${
                                    typeFilter === 'income'
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                Income ({counts.income})
                            </button>
                            <button
                                type="button"
                                onClick={() => setTypeFilter('transfer')}
                                className={`py-1.5 font-bold uppercase transition-colors cursor-pointer truncate px-1 ${
                                    typeFilter === 'transfer'
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                            >
                                Transfer ({counts.transfer})
                            </button>
                        </div>
                    )}

                    <div className="max-h-48 overflow-y-auto space-y-1.5 border border-slate-200 p-2.5 bg-background [scrollbar-width:thin]">
                        {filteredCategories.length === 0 ? (
                            <p className="text-slate-600 text-center py-4 font-sans text-xs">
                                {customCategories.length === 0
                                    ? 'No custom categories created yet. Create one below.'
                                    : `No ${typeFilter} categories found.`}
                            </p>
                        ) : (
                            filteredCategories.map((cat) => {
                                const isIncome = cat.type === 'income' || cat.type === 'credit';
                                const isTransfer = cat.type === 'transfer';
                                return (
                                    <div
                                        key={cat.id}
                                        className="flex items-center justify-between p-2 bg-white border border-slate-200 hover:border-slate-400 transition-colors"
                                    >
                                        <div className="flex items-center gap-2">
                                            {cat.color && (
                                                <span
                                                    className="h-2.5 w-2.5 rounded-full inline-block shrink-0 border border-slate-300"
                                                    style={{ backgroundColor: cat.color }}
                                                />
                                            )}
                                            <span
                                                className={`text-[9px] font-bold px-1.5 py-0.5 border ${
                                                    isIncome
                                                        ? 'border-emerald-300 text-emerald-800 bg-emerald-50'
                                                        : isTransfer
                                                        ? 'border-blue-300 text-blue-800 bg-blue-50'
                                                        : 'border-slate-300 text-slate-700 bg-slate-50'
                                                }`}
                                            >
                                                {isIncome ? 'INCOME' : isTransfer ? 'TRANSFER' : 'EXPENSE'}
                                            </span>
                                            <span className="font-bold text-slate-900 text-xs">
                                                {cat.name}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => deleteCategory(cat.id, cat.name)}
                                            className="p-1 text-slate-600 hover:text-rose-700 transition-colors cursor-pointer"
                                            title="Delete Category"
                                            aria-label={`Delete category ${cat.name}`}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Add New Category Form */}
                <form
                    onSubmit={submitCategory}
                    className="space-y-4 font-mono text-xs pt-4 border-t border-slate-200"
                >
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                        Add New Category
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-7">
                            <InputLabel htmlFor="modal_cat_name" value="Category Name" />
                            <TextInput
                                id="modal_cat_name"
                                type="text"
                                className="w-full mt-1"
                                value={form.data.name}
                                onChange={(e) => form.setData('name', e.target.value)}
                                placeholder={
                                    form.data.type === 'expense'
                                        ? 'e.g. Software, Utilities, Rent, Subscriptions'
                                        : form.data.type === 'income'
                                        ? 'e.g. Freelance, Dividends, Salary, Bonus'
                                        : 'e.g. DPS Savings, Investment, Debt Repayment'
                                }
                                required
                            />
                        </div>

                        <div className="sm:col-span-5">
                            <InputLabel htmlFor="modal_cat_type" value="Category Type" />
                            <select
                                id="modal_cat_type"
                                className="form-select disabled:bg-slate-100 disabled:text-slate-600 disabled:cursor-not-allowed"
                                value={form.data.type}
                                onChange={(e) => form.setData('type', e.target.value as any)}
                                disabled={Boolean(restrictType)}
                            >
                                {(!restrictType || restrictType === 'expense') && (
                                    <option value="expense">Expense</option>
                                )}
                                {(!restrictType || restrictType === 'income') && (
                                    <option value="income">Income</option>
                                )}
                                {(!restrictType || restrictType === 'transfer') && (
                                    <option value="transfer">Transfer</option>
                                )}
                            </select>
                        </div>
                    </div>
                    <InputError message={form.errors.name} className="mt-1" />

                    {/* Color Swatch Picker */}
                    <div className="space-y-1.5 pt-1">
                        <InputLabel value="Category Tag Color" />
                        <div className="flex items-center gap-2 flex-wrap">
                            {COLOR_PRESETS.map((color) => (
                                <button
                                    key={color}
                                    type="button"
                                    onClick={() => form.setData('color', color)}
                                    className={`h-6 w-6 rounded-full border transition-all cursor-pointer ${
                                        form.data.color === color
                                            ? 'ring-2 ring-slate-900 ring-offset-1 scale-110'
                                            : 'border-slate-300 hover:scale-105'
                                    }`}
                                    style={{ backgroundColor: color }}
                                    title={color}
                                    aria-label={`Select color ${color}`}
                                />
                            ))}
                        </div>
                    </div>

                    <div className="pt-2 flex items-center justify-end gap-3">
                        <PrimaryButton type="submit" disabled={form.processing}>
                            <Plus className="h-3.5 w-3.5 mr-1" />
                            <span>Create Category</span>
                        </PrimaryButton>
                    </div>
                </form>
            </div>
        </Modal>
    );
}
