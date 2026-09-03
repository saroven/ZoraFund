import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Plus,
    Search,
    Download,
    ArrowUpRight,
    ArrowDownLeft,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Edit2,
    Trash2,
    X,
    RefreshCw,
    Tag
} from 'lucide-react';
import { useState } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';

interface Category {
    id: string;
    name: string;
    type: 'credit' | 'debit';
    color: string | null;
    icon: string | null;
}

interface Account {
    id: string;
    name: string;
    type: string;
}

interface Transaction {
    id: string;
    account_id: string;
    to_account_id: string | null;
    category_id: string | null;
    type: 'credit' | 'debit' | 'transfer';
    amount: number;
    description: string | null;
    notes: string | null;
    transaction_date: string;
    reference: string | null;
    payee: string | null;
    is_recurring: boolean;
    tags: string[] | null;
    account: Account;
    to_account: Account | null;
    category: Category | null;
}

interface Props {
    transactions: {
        data: Transaction[];
        links: any[];
        current_page: number;
        last_page: number;
    };
    accounts: Account[];
    categories: Category[];
    filters: any;
}

export default function Index({ transactions, accounts = [], categories = [], filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(value);
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(route('transactions.index'), { ...filters, search }, { preserveState: true });
    };

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        account_id: '',
        to_account_id: '',
        category_id: '',
        type: 'debit',
        amount: '',
        description: '',
        payee: '',
        transaction_date: new Date().toISOString().split('T')[0],
        reference: '',
        notes: '',
    });

    const categoryForm = useForm({
        name: '',
        type: 'debit',
        color: '#4f46e5',
    });

    const openCreateModal = () => {
        reset();
        if (accounts.length > 0) setData('account_id', accounts[0].id);
        clearErrors();
        setEditingTransaction(null);
        setIsModalOpen(true);
    };

    const openEditModal = (tx: Transaction) => {
        setEditingTransaction(tx);
        setData({
            account_id: tx.account_id,
            to_account_id: tx.to_account_id || '',
            category_id: tx.category_id || '',
            type: tx.type,
            amount: tx.amount.toString(),
            description: tx.description || '',
            payee: tx.payee || '',
            transaction_date: tx.transaction_date.split('T')[0],
            reference: tx.reference || '',
            notes: tx.notes || '',
        });
        clearErrors();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingTransaction(null);
        reset();
    };

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingTransaction) {
            put(route('transactions.update', editingTransaction.id), {
                onSuccess: () => closeModal(),
            });
        } else {
            post(route('transactions.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const deleteTransaction = (id: string) => {
        if (confirm('Are you sure you want to delete this transaction? This will update your account balance.')) {
            destroy(route('transactions.destroy', id));
        }
    };

    const submitCategory = (e: React.FormEvent) => {
        e.preventDefault();
        categoryForm.post(route('categories.store'), {
            onSuccess: () => {
                categoryForm.reset();
                setIsCategoryModalOpen(false);
            },
        });
    };

    return (
        <AppLayout header="Transaction Ledger">
            <Head title="Transactions" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Transaction Ledger</h2>
                        <p className="text-xs text-slate-500 mt-0.5">Comprehensive audit trail of income, expenses, and account transfers</p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setIsCategoryModalOpen(true)}
                            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                            <Tag className="h-4 w-4 text-indigo-600" />
                            <span>+ Add Category</span>
                        </button>
                        <button
                            onClick={() => window.location.href = route('transactions.export')}
                            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
                        >
                            <Download className="h-4 w-4 text-slate-500" />
                            <span>Export Data</span>
                        </button>
                        <button
                            onClick={openCreateModal}
                            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Record Transaction</span>
                        </button>
                    </div>
                </div>

                {/* Toolbar Filters */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                        <form onSubmit={handleSearch} className="relative flex-1">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by description, payee, or reference..."
                                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-10 pr-4 text-xs font-medium focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:text-slate-400 outline-none"
                            />
                        </form>

                        <div className="flex flex-wrap items-center gap-3">
                            <select
                                className="h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none cursor-pointer"
                                value={filters.type || ''}
                                onChange={(e) => router.get(route('transactions.index'), { ...filters, type: e.target.value }, { preserveState: true })}
                            >
                                <option value="">All Types</option>
                                <option value="credit">Income</option>
                                <option value="debit">Expense</option>
                                <option value="transfer">Transfer</option>
                            </select>

                            <select
                                className="h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none cursor-pointer"
                                value={filters.account_id || ''}
                                onChange={(e) => router.get(route('transactions.index'), { ...filters, account_id: e.target.value }, { preserveState: true })}
                            >
                                <option value="">All Accounts</option>
                                {accounts.map(acc => (
                                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                                ))}
                            </select>

                            {/* Interactive Date Range Pickers */}
                            <div className="flex items-center gap-2">
                                <div className="relative flex items-center">
                                    <input
                                        type="date"
                                        value={filters.date_from || ''}
                                        onChange={(e) => router.get(route('transactions.index'), { ...filters, date_from: e.target.value }, { preserveState: true })}
                                        onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
                                        title="From Date"
                                    />
                                </div>
                                <span className="text-xs text-slate-400 font-bold">-</span>
                                <div className="relative flex items-center">
                                    <input
                                        type="date"
                                        value={filters.date_to || ''}
                                        onChange={(e) => router.get(route('transactions.index'), { ...filters, date_to: e.target.value }, { preserveState: true })}
                                        onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                                        className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none cursor-pointer"
                                        title="To Date"
                                    />
                                </div>
                                {(filters.date_from || filters.date_to) && (
                                    <button
                                        onClick={() => router.get(route('transactions.index'), { ...filters, date_from: '', date_to: '' }, { preserveState: true })}
                                        className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                                        title="Clear date filter"
                                    >
                                        <X className="h-4 w-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Transactions Table Card */}
                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-slate-50/80 border-b border-slate-200/80">
                                <tr>
                                    <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Transaction</th>
                                    <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Category</th>
                                    <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Account</th>
                                    <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider">Date</th>
                                    <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider text-right">Amount</th>
                                    <th className="px-6 py-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {transactions.data.map((tx) => (
                                    <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors group">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 ${
                                                    tx.type === 'credit' ? 'bg-emerald-50 text-emerald-600' :
                                                    tx.type === 'transfer' ? 'bg-indigo-50 text-indigo-600' : 'bg-rose-50 text-rose-600'
                                                }`}>
                                                    {tx.type === 'credit' ? <ArrowDownLeft className="h-4 w-4" /> :
                                                     tx.type === 'transfer' ? <RefreshCw className="h-4 w-4" /> : <ArrowUpRight className="h-4 w-4" />}
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">
                                                        {tx.type === 'transfer' ? (
                                                            `Transfer to ${tx.to_account?.name || 'External Account'}`
                                                        ) : (
                                                            tx.description || tx.payee || 'Transaction Record'
                                                        )}
                                                    </p>
                                                    {tx.reference && <p className="text-[10px] font-mono text-slate-400 mt-0.5">Ref: {tx.reference}</p>}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                                                style={{ backgroundColor: `${tx.category?.color || '#64748b'}15`, color: tx.category?.color || '#64748b' }}
                                            >
                                                <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: tx.category?.color || '#64748b' }} />
                                                {tx.category?.name || 'Uncategorized'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-xs text-slate-700 font-semibold">{tx.account.name}</span>
                                        </td>
                                        <td className="px-6 py-4 text-xs text-slate-500 font-medium">
                                            {new Date(tx.transaction_date).toLocaleDateString('en-GB', {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric'
                                            })}
                                        </td>
                                        <td className={`px-6 py-4 text-xs font-black text-right tabular-nums font-sans ${
                                            tx.type === 'credit' ? 'text-emerald-600' : 'text-slate-900'
                                        }`}>
                                            {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    onClick={() => openEditModal(tx)}
                                                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                                    title="Edit Transaction"
                                                >
                                                    <Edit2 className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                    onClick={() => deleteTransaction(tx.id)}
                                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                    title="Delete Transaction"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {transactions.last_page > 1 && (
                        <div className="px-6 py-4 bg-slate-50/80 border-t border-slate-200/80 flex items-center justify-between">
                            <p className="text-xs text-slate-500 font-medium">
                                Page <strong className="text-slate-900">{transactions.current_page}</strong> of <strong className="text-slate-900">{transactions.last_page}</strong>
                            </p>
                            <div className="flex gap-2">
                                <button
                                    disabled={transactions.current_page === 1}
                                    onClick={() => router.get(transactions.links[0].url)}
                                    className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-30 cursor-pointer transition-colors"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <button
                                    disabled={transactions.current_page === transactions.last_page}
                                    onClick={() => router.get(transactions.links[transactions.links.length - 1].url)}
                                    className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 disabled:opacity-30 cursor-pointer transition-colors"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Create/Edit Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={submit} className="p-6 sm:p-8">
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                                {editingTransaction ? 'Edit Transaction Record' : 'Record New Transaction'}
                            </h2>
                            <button type="button" onClick={closeModal} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors">
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Type Tabs */}
                        <div className="flex p-1 bg-slate-100/80 rounded-xl mb-6">
                            <button
                                type="button"
                                onClick={() => setData('type', 'debit')}
                                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                                    data.type === 'debit' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                                }`}
                            >
                                Expense
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('type', 'credit')}
                                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                                    data.type === 'credit' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                                }`}
                            >
                                Income
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('type', 'transfer')}
                                className={`flex-1 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                                    data.type === 'transfer' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-700'
                                }`}
                            >
                                Transfer
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Styled Amount Input with BDT Prefix */}
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="amount" value="Amount (BDT)" />
                                <div className="relative flex items-center bg-slate-50/80 border border-slate-200 rounded-2xl px-4 py-2 focus-within:bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all shadow-2xs">
                                    <span className="text-xl font-bold text-slate-400 mr-2">৳</span>
                                    <input
                                        id="amount"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-2xl font-black tabular-nums font-sans text-slate-900 border-none outline-none focus:ring-0 p-0"
                                        value={data.amount}
                                        onChange={(e) => setData('amount', e.target.value)}
                                        required
                                        placeholder="0.00"
                                        autoFocus
                                    />
                                </div>
                                <InputError message={errors.amount} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="account_id" value={data.type === 'transfer' ? 'From Account' : 'Account'} />
                                <select
                                    id="account_id"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none shadow-2xs cursor-pointer"
                                    value={data.account_id}
                                    onChange={(e) => setData('account_id', e.target.value)}
                                    required
                                >
                                    <option value="">Select Account</option>
                                    {accounts.map(acc => (
                                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                                    ))}
                                </select>
                                <InputError message={errors.account_id} className="mt-1.5" />
                            </div>

                            {data.type === 'transfer' ? (
                                <div>
                                    <InputLabel htmlFor="to_account_id" value="To Account" />
                                    <select
                                        id="to_account_id"
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none shadow-2xs cursor-pointer"
                                        value={data.to_account_id}
                                        onChange={(e) => setData('to_account_id', e.target.value)}
                                        required
                                    >
                                        <option value="">Select Destination</option>
                                        {accounts.filter(acc => acc.id !== data.account_id).map(acc => (
                                            <option key={acc.id} value={acc.id}>{acc.name}</option>
                                        ))}
                                    </select>
                                    <InputError message={errors.to_account_id} className="mt-1.5" />
                                </div>
                            ) : (
                                <div>
                                    <div className="flex items-center justify-between">
                                        <InputLabel htmlFor="category_id" value="Category" />
                                        <button
                                            type="button"
                                            onClick={() => setIsCategoryModalOpen(true)}
                                            className="text-[10px] font-bold text-indigo-600 hover:underline mb-1"
                                        >
                                            + New Category
                                        </button>
                                    </div>
                                    <select
                                        id="category_id"
                                        className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none shadow-2xs cursor-pointer"
                                        value={data.category_id}
                                        onChange={(e) => setData('category_id', e.target.value)}
                                    >
                                        <option value="">Select Category</option>
                                        {categories.filter(c => c.type === (data.type === 'credit' ? 'credit' : 'debit')).map(cat => (
                                            <option key={cat.id} value={cat.id}>{cat.name}</option>
                                        ))}
                                    </select>
                                    <InputError message={errors.category_id} className="mt-1.5" />
                                </div>
                            )}

                            <div className="md:col-span-2">
                                <InputLabel htmlFor="description" value="Description" />
                                <TextInput
                                    id="description"
                                    type="text"
                                    className="w-full"
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder="What was this transaction for?"
                                />
                                <InputError message={errors.description} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="payee" value="Payee / Payer" />
                                <TextInput
                                    id="payee"
                                    type="text"
                                    className="w-full"
                                    value={data.payee}
                                    onChange={(e) => setData('payee', e.target.value)}
                                    placeholder="Entity paid or received from"
                                />
                                <InputError message={errors.payee} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="transaction_date" value="Transaction Date" />
                                <TextInput
                                    id="transaction_date"
                                    type="date"
                                    className="w-full cursor-pointer"
                                    value={data.transaction_date}
                                    onChange={(e) => setData('transaction_date', e.target.value)}
                                    onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                                    required
                                />
                                <InputError message={errors.transaction_date} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="reference" value="Reference Number" />
                                <TextInput
                                    id="reference"
                                    type="text"
                                    className="w-full"
                                    value={data.reference}
                                    onChange={(e) => setData('reference', e.target.value)}
                                    placeholder="Ref #, Txn ID, or Invoice #"
                                />
                                <InputError message={errors.reference} className="mt-1.5" />
                            </div>

                            <div className="md:col-span-2">
                                <InputLabel htmlFor="notes" value="Notes" />
                                <textarea
                                    id="notes"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none shadow-2xs"
                                    rows={2}
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    placeholder="Additional audit notes..."
                                />
                                <InputError message={errors.notes} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                            <SecondaryButton onClick={closeModal} type="button">
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton disabled={processing}>
                                {editingTransaction ? 'Save Changes' : 'Record Transaction'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Add Custom Category Modal */}
                <Modal show={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} maxWidth="md">
                    <form onSubmit={submitCategory} className="p-6 sm:p-8 space-y-6">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-900 tracking-tight">Create Custom Category</h3>
                                <p className="text-xs text-slate-500 mt-0.5">Organize transactions into custom expense or income categories</p>
                            </div>
                            <button type="button" onClick={() => setIsCategoryModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors">
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <InputLabel htmlFor="cat_name" value="Category Name" />
                                <TextInput
                                    id="cat_name"
                                    type="text"
                                    className="w-full"
                                    value={categoryForm.data.name}
                                    onChange={(e) => categoryForm.setData('name', e.target.value)}
                                    placeholder="e.g. Freelance Income, Software Subscriptions"
                                    required
                                    autoFocus
                                />
                                <InputError message={categoryForm.errors.name} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="cat_type" value="Category Type" />
                                <select
                                    id="cat_type"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none cursor-pointer"
                                    value={categoryForm.data.type}
                                    onChange={(e) => categoryForm.setData('type', e.target.value as any)}
                                >
                                    <option value="debit">Expense Category</option>
                                    <option value="credit">Income Category</option>
                                </select>
                            </div>

                            <div>
                                <InputLabel htmlFor="cat_color" value="Accent Color" />
                                <div className="flex items-center gap-3">
                                    <input
                                        id="cat_color"
                                        type="color"
                                        value={categoryForm.data.color}
                                        onChange={(e) => categoryForm.setData('color', e.target.value)}
                                        className="h-10 w-16 p-1 rounded-xl border border-slate-200 cursor-pointer"
                                    />
                                    <span className="text-xs font-mono text-slate-600 font-bold">{categoryForm.data.color}</span>
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                            <SecondaryButton onClick={() => setIsCategoryModalOpen(false)} type="button">
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton disabled={categoryForm.processing}>
                                Create Category
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
