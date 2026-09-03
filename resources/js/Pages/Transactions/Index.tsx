import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm } from '@inertiajs/react';
import {
    Plus,
    Search,
    Download,
    ArrowUpRight,
    ArrowDownLeft,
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
        color: '#0f172a',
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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">AUDITED LEDGER</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Transaction Stream</h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                        <button
                            onClick={() => setIsCategoryModalOpen(true)}
                            className="px-3.5 py-2.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-bold uppercase transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                            <Tag className="h-4 w-4" />
                            <span>+ Add Category</span>
                        </button>
                        <button
                            onClick={() => window.location.href = route('transactions.export')}
                            className="px-4 py-2.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-bold uppercase transition-colors inline-flex items-center gap-2 cursor-pointer"
                        >
                            <Download className="h-4 w-4 text-slate-500" />
                            <span>Export Data</span>
                        </button>
                        <button
                            onClick={openCreateModal}
                            className="px-5 py-2.5 bg-slate-900 text-white font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors inline-flex items-center gap-2 cursor-pointer"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Record Txn</span>
                        </button>
                    </div>
                </div>

                {/* Toolbar Filters */}
                <div className="border-2 border-slate-900 bg-white p-4 space-y-4">
                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                        <form onSubmit={handleSearch} className="relative flex-1">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search by description, payee, or reference..."
                                className="h-10 w-full border border-slate-300 bg-[#FBFBFA] pl-10 pr-4 text-xs font-mono text-slate-900 focus:border-slate-900 focus:outline-none"
                            />
                        </form>

                        <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
                            <select
                                className="h-10 border border-slate-300 bg-white px-3.5 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                value={filters.type || ''}
                                onChange={(e) => router.get(route('transactions.index'), { ...filters, type: e.target.value }, { preserveState: true })}
                            >
                                <option value="">All Types</option>
                                <option value="credit">Income</option>
                                <option value="debit">Expense</option>
                                <option value="transfer">Transfer</option>
                            </select>

                            <select
                                className="h-10 border border-slate-300 bg-white px-3.5 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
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
                                <input
                                    type="date"
                                    value={filters.date_from || ''}
                                    onChange={(e) => router.get(route('transactions.index'), { ...filters, date_from: e.target.value }, { preserveState: true })}
                                    onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                                    className="h-10 border border-slate-300 bg-white px-3 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                    title="From Date"
                                />
                                <span className="text-slate-400 font-bold">-</span>
                                <input
                                    type="date"
                                    value={filters.date_to || ''}
                                    onChange={(e) => router.get(route('transactions.index'), { ...filters, date_to: e.target.value }, { preserveState: true })}
                                    onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                                    className="h-10 border border-slate-300 bg-white px-3 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                    title="To Date"
                                />
                                {(filters.date_from || filters.date_to) && (
                                    <button
                                        onClick={() => router.get(route('transactions.index'), { ...filters, date_from: '', date_to: '' }, { preserveState: true })}
                                        className="p-2 text-slate-500 hover:text-slate-900 border border-slate-300 cursor-pointer"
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
                <div className="border-2 border-slate-900 bg-white overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead className="bg-[#FBFBFA] border-b border-slate-200">
                                <tr>
                                    <th className="px-6 py-4 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest">Transaction</th>
                                    <th className="px-6 py-4 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest">Category</th>
                                    <th className="px-6 py-4 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest">Account</th>
                                    <th className="px-6 py-4 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest">Date</th>
                                    <th className="px-6 py-4 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest text-right">Amount</th>
                                    <th className="px-6 py-4 text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 font-sans">
                                {transactions.data.map((tx) => (
                                    <tr key={tx.id} className="hover:bg-[#FBFBFA] transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center shrink-0">
                                                    {tx.type === 'credit' ? <ArrowDownLeft className="h-4 w-4 text-emerald-800" /> :
                                                     tx.type === 'transfer' ? <RefreshCw className="h-4 w-4 text-slate-900" /> : <ArrowUpRight className="h-4 w-4 text-slate-900" />}
                                                </div>
                                                <div>
                                                    <p className="text-xs font-bold text-slate-900">
                                                        {tx.type === 'transfer' ? (
                                                            `Transfer to ${tx.to_account?.name || 'External Account'}`
                                                        ) : (
                                                            tx.description || tx.payee || 'Transaction Record'
                                                        )}
                                                    </p>
                                                    {tx.reference && <p className="text-[10px] font-mono text-slate-500 mt-0.5">Ref: {tx.reference}</p>}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-[11px] font-mono font-bold border border-slate-300 px-2 py-0.5 bg-[#FBFBFA]">
                                                {tx.category?.name || 'General'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className="text-xs font-mono font-semibold text-slate-900">{tx.account.name}</span>
                                        </td>
                                        <td className="px-6 py-4 text-xs font-mono text-slate-500">
                                            {new Date(tx.transaction_date).toLocaleDateString('en-GB', {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric'
                                            })}
                                        </td>
                                        <td className={`px-6 py-4 text-xs font-mono font-bold text-right tabular-nums ${
                                            tx.type === 'credit' ? 'text-emerald-800' : 'text-slate-900'
                                        }`}>
                                            {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-1">
                                                <button
                                                    onClick={() => openEditModal(tx)}
                                                    className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                                    title="Edit Transaction"
                                                >
                                                    <Edit2 className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                    onClick={() => deleteTransaction(tx.id)}
                                                    className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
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
                        <div className="px-6 py-4 bg-[#FBFBFA] border-t border-slate-200 flex items-center justify-between font-mono text-xs">
                            <p className="text-slate-500">
                                PAGE <strong className="text-slate-900">{transactions.current_page}</strong> OF <strong className="text-slate-900">{transactions.last_page}</strong>
                            </p>
                            <div className="flex gap-2">
                                <button
                                    disabled={transactions.current_page === 1}
                                    onClick={() => router.get(transactions.links[0].url)}
                                    className="p-2 border border-slate-300 bg-white hover:border-slate-900 disabled:opacity-30 cursor-pointer"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <button
                                    disabled={transactions.current_page === transactions.last_page}
                                    onClick={() => router.get(transactions.links[transactions.links.length - 1].url)}
                                    className="p-2 border border-slate-300 bg-white hover:border-slate-900 disabled:opacity-30 cursor-pointer"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Create/Edit Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={submit} className="p-8 space-y-6 bg-white border-2 border-slate-900">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">LEDGER ENTRY</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">
                                    {editingTransaction ? 'Edit Transaction Record' : 'Record New Transaction'}
                                </h2>
                            </div>
                            <button type="button" onClick={closeModal} className="p-1 text-slate-500 hover:text-slate-900">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Type Tabs */}
                        <div className="flex border border-slate-900 text-xs font-mono">
                            <button
                                type="button"
                                onClick={() => setData('type', 'debit')}
                                className={`flex-1 py-2 font-bold uppercase transition-colors ${
                                    data.type === 'debit' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Expense
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('type', 'credit')}
                                className={`flex-1 py-2 font-bold uppercase transition-colors ${
                                    data.type === 'credit' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Income
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('type', 'transfer')}
                                className={`flex-1 py-2 font-bold uppercase transition-colors ${
                                    data.type === 'transfer' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Transfer
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="amount" value="Amount (BDT)" />
                                <div className="flex items-center border border-slate-300 bg-[#FBFBFA] px-4 py-2 mt-1">
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">৳</span>
                                    <input
                                        id="amount"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-2xl font-mono font-bold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                        value={data.amount}
                                        onChange={(e) => setData('amount', e.target.value)}
                                        required
                                        placeholder="0.00"
                                    />
                                </div>
                                <InputError message={errors.amount} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="account_id" value={data.type === 'transfer' ? 'From Account' : 'Account'} />
                                <select
                                    id="account_id"
                                    className="w-full mt-1 border border-slate-300 bg-[#FBFBFA] px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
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
                                        className="w-full mt-1 border border-slate-300 bg-[#FBFBFA] px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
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
                                    <InputLabel htmlFor="category_id" value="Category" />
                                    <select
                                        id="category_id"
                                        className="w-full mt-1 border border-slate-300 bg-[#FBFBFA] px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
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
                                    className="w-full mt-1"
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
                                    className="w-full mt-1"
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
                                    className="w-full mt-1 cursor-pointer"
                                    value={data.transaction_date}
                                    onChange={(e) => setData('transaction_date', e.target.value)}
                                    onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                                    required
                                />
                                <InputError message={errors.transaction_date} className="mt-1.5" />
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
                                {editingTransaction ? 'Save Changes' : 'Record Transaction'}
                            </button>
                        </div>
                    </form>
                </Modal>

                {/* Add Custom Category Modal */}
                <Modal show={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} maxWidth="md">
                    <form onSubmit={submitCategory} className="p-8 space-y-6 bg-white border-2 border-slate-900">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">TAXONOMY</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">Create Custom Category</h3>
                            </div>
                            <button type="button" onClick={() => setIsCategoryModalOpen(false)} className="p-1 text-slate-500 hover:text-slate-900">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-4 font-mono text-xs">
                            <div>
                                <InputLabel htmlFor="cat_name" value="Category Name" />
                                <TextInput
                                    id="cat_name"
                                    type="text"
                                    className="w-full mt-1"
                                    value={categoryForm.data.name}
                                    onChange={(e) => categoryForm.setData('name', e.target.value)}
                                    placeholder="e.g. Freelance Income, Subscriptions"
                                    required
                                />
                                <InputError message={categoryForm.errors.name} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="cat_type" value="Category Type" />
                                <select
                                    id="cat_type"
                                    className="w-full mt-1 border border-slate-300 bg-[#FBFBFA] px-3.5 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none"
                                    value={categoryForm.data.type}
                                    onChange={(e) => categoryForm.setData('type', e.target.value as any)}
                                >
                                    <option value="debit">Expense Category</option>
                                    <option value="credit">Income Category</option>
                                </select>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <button
                                type="button"
                                onClick={() => setIsCategoryModalOpen(false)}
                                className="px-4 py-2 border border-slate-300 text-slate-700 uppercase font-bold hover:border-slate-900 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={categoryForm.processing}
                                className="px-5 py-2 bg-slate-900 text-white uppercase font-bold hover:bg-slate-800 transition-colors"
                            >
                                Create Category
                            </button>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
