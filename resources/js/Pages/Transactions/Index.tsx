import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Plus,
    Search,
    Filter,
    Download,
    ArrowUpRight,
    ArrowDownLeft,
    Calendar,
    ChevronLeft,
    ChevronRight,
    Edit2,
    Trash2,
    MoreVertical,
    X,
    Check,
    RefreshCw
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

export default function Index({ transactions, accounts, categories, filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [isModalOpen, setIsModalOpen] = useState(false);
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

    return (
        <AppLayout header="Transactions">
            <Head title="Transactions" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Transaction History</h2>
                    <p className="text-slate-500">Track and manage your income and expenses</p>
                </div>
                <div className="flex gap-3">
                    <button className="btn btn-outline gap-2 h-11">
                        <Download className="h-5 w-5" />
                        Export
                    </button>
                    <button 
                        onClick={openCreateModal}
                        className="btn btn-primary gap-2 h-11"
                    >
                        <Plus className="h-5 w-5" />
                        Add Transaction
                    </button>
                </div>
            </div>

            {/* Filters Toolbar */}
            <div className="card p-4 mb-6">
                <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    <form onSubmit={handleSearch} className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search by description or payee..."
                            className="h-11 w-full rounded-xl border-slate-200 bg-slate-50 pl-10 text-sm focus:border-primary focus:ring-primary"
                        />
                    </form>

                    <div className="flex flex-wrap items-center gap-3">
                        <select
                            className="h-11 rounded-xl border-slate-200 bg-white text-sm focus:border-primary focus:ring-primary"
                            value={filters.type || ''}
                            onChange={(e) => router.get(route('transactions.index'), { ...filters, type: e.target.value })}
                        >
                            <option value="">All Types</option>
                            <option value="credit">Income</option>
                            <option value="debit">Expense</option>
                            <option value="transfer">Transfer</option>
                        </select>

                        <select
                            className="h-11 rounded-xl border-slate-200 bg-white text-sm focus:border-primary focus:ring-primary"
                            value={filters.account_id || ''}
                            onChange={(e) => router.get(route('transactions.index'), { ...filters, account_id: e.target.value })}
                        >
                            <option value="">All Accounts</option>
                            {accounts.map(acc => (
                                <option key={acc.id} value={acc.id}>{acc.name}</option>
                            ))}
                        </select>

                        <button className="btn btn-outline h-11 gap-2">
                            <Calendar className="h-4 w-4" />
                            Date Range
                        </button>
                    </div>
                </div>
            </div>

            {/* Transactions Table */}
            <div className="card overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Transaction</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Category</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Account</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Date</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Amount</th>
                                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {transactions.data.map((tx) => (
                                <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors group">
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                            <div className={`h-10 w-10 rounded-full flex items-center justify-center ${
                                                tx.type === 'credit' ? 'bg-green-50 text-green-600' : 
                                                tx.type === 'transfer' ? 'bg-blue-50 text-blue-600' : 'bg-red-50 text-red-600'
                                            }`}>
                                                {tx.type === 'credit' ? <ArrowDownLeft className="h-5 w-5" /> : 
                                                 tx.type === 'transfer' ? <RefreshCw className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-900 group-hover:text-primary transition-colors">
                                                    {tx.type === 'transfer' ? (
                                                        `Transfer to ${tx.to_account?.name || 'External'}`
                                                    ) : (
                                                        tx.description || tx.payee || 'Transaction'
                                                    )}
                                                </p>
                                                {tx.reference && <p className="text-xs text-slate-400">Ref: {tx.reference}</p>}
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span
                                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold shadow-sm"
                                            style={{ backgroundColor: `${tx.category?.color || '#64748b'}15`, color: tx.category?.color || '#64748b' }}
                                        >
                                            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tx.category?.color || '#64748b' }} />
                                            {tx.category?.name || 'Uncategorized'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <div className="flex items-center gap-2">
                                            <span className="text-sm text-slate-600 font-medium">{tx.account.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-sm text-slate-500">
                                        {new Date(tx.transaction_date).toLocaleDateString('en-GB', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric'
                                        })}
                                    </td>
                                    <td className={`px-6 py-4 text-sm font-black text-right ${tx.type === 'credit' ? 'text-green-600' : 'text-slate-900'}`}>
                                        {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button 
                                                onClick={() => openEditModal(tx)}
                                                className="p-2 text-slate-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                                            >
                                                <Edit2 className="h-4 w-4" />
                                            </button>
                                            <button 
                                                onClick={() => deleteTransaction(tx.id)}
                                                className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                            >
                                                <Trash2 className="h-4 w-4" />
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
                    <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                        <p className="text-sm text-slate-500">
                            Showing page <span className="font-bold text-slate-900">{transactions.current_page}</span> of <span className="font-bold text-slate-900">{transactions.last_page}</span>
                        </p>
                        <div className="flex gap-2">
                            <button
                                disabled={transactions.current_page === 1}
                                onClick={() => router.get(transactions.links[0].url)}
                                className="btn btn-outline h-9 px-3 disabled:opacity-30"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>
                            <button
                                disabled={transactions.current_page === transactions.last_page}
                                onClick={() => router.get(transactions.links[transactions.links.length - 1].url)}
                                className="btn btn-outline h-9 px-3 disabled:opacity-30"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Create/Edit Modal */}
            <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                <form onSubmit={submit} className="p-8">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-2xl font-bold text-slate-900">
                            {editingTransaction ? 'Edit Transaction' : 'Record Transaction'}
                        </h2>
                        <button type="button" onClick={closeModal} className="text-slate-400 hover:text-slate-600">
                            <X className="h-6 w-6" />
                        </button>
                    </div>

                    <div className="flex p-1 bg-slate-100 rounded-xl mb-8">
                        <button
                            type="button"
                            onClick={() => setData('type', 'debit')}
                            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                                data.type === 'debit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            Expense
                        </button>
                        <button
                            type="button"
                            onClick={() => setData('type', 'credit')}
                            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                                data.type === 'credit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            Income
                        </button>
                        <button
                            type="button"
                            onClick={() => setData('type', 'transfer')}
                            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${
                                data.type === 'transfer' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                            }`}
                        >
                            Transfer
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="md:col-span-2">
                            <InputLabel htmlFor="amount" value="Amount (BDT)" />
                            <TextInput
                                id="amount"
                                type="number"
                                step="0.01"
                                className="mt-1 block w-full text-2xl font-bold font-mono"
                                value={data.amount}
                                onChange={(e) => setData('amount', e.target.value)}
                                required
                                placeholder="0.00"
                            />
                            <InputError message={errors.amount} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="account_id" value={data.type === 'transfer' ? 'From Account' : 'Account'} />
                            <select
                                id="account_id"
                                className="mt-1 block w-full rounded-xl border-slate-200 focus:border-primary focus:ring-primary shadow-sm"
                                value={data.account_id}
                                onChange={(e) => setData('account_id', e.target.value)}
                                required
                            >
                                <option value="">Select Account</option>
                                {accounts.map(acc => (
                                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                                ))}
                            </select>
                            <InputError message={errors.account_id} className="mt-2" />
                        </div>

                        {data.type === 'transfer' ? (
                            <div>
                                <InputLabel htmlFor="to_account_id" value="To Account" />
                                <select
                                    id="to_account_id"
                                    className="mt-1 block w-full rounded-xl border-slate-200 focus:border-primary focus:ring-primary shadow-sm"
                                    value={data.to_account_id}
                                    onChange={(e) => setData('to_account_id', e.target.value)}
                                    required
                                >
                                    <option value="">Select Destination</option>
                                    {accounts.filter(acc => acc.id !== data.account_id).map(acc => (
                                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                                    ))}
                                </select>
                                <InputError message={errors.to_account_id} className="mt-2" />
                            </div>
                        ) : (
                            <div>
                                <InputLabel htmlFor="category_id" value="Category" />
                                <select
                                    id="category_id"
                                    className="mt-1 block w-full rounded-xl border-slate-200 focus:border-primary focus:ring-primary shadow-sm"
                                    value={data.category_id}
                                    onChange={(e) => setData('category_id', e.target.value)}
                                >
                                    <option value="">Select Category</option>
                                    {categories.filter(c => c.type === data.type).map(cat => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                </select>
                                <InputError message={errors.category_id} className="mt-2" />
                            </div>
                        )}

                        <div className="md:col-span-2">
                            <InputLabel htmlFor="description" value="Description" />
                            <TextInput
                                id="description"
                                type="text"
                                className="mt-1 block w-full"
                                value={data.description}
                                onChange={(e) => setData('description', e.target.value)}
                                placeholder="What was this for?"
                            />
                            <InputError message={errors.description} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="payee" value="Payee / Payer" />
                            <TextInput
                                id="payee"
                                type="text"
                                className="mt-1 block w-full"
                                value={data.payee}
                                onChange={(e) => setData('payee', e.target.value)}
                                placeholder="Who did you pay?"
                            />
                            <InputError message={errors.payee} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="transaction_date" value="Date" />
                            <TextInput
                                id="transaction_date"
                                type="date"
                                className="mt-1 block w-full"
                                value={data.transaction_date}
                                onChange={(e) => setData('transaction_date', e.target.value)}
                                required
                            />
                            <InputError message={errors.transaction_date} className="mt-2" />
                        </div>

                        <div>
                            <InputLabel htmlFor="reference" value="Reference" />
                            <TextInput
                                id="reference"
                                type="text"
                                className="mt-1 block w-full"
                                value={data.reference}
                                onChange={(e) => setData('reference', e.target.value)}
                                placeholder="Ref #, Invoice #"
                            />
                            <InputError message={errors.reference} className="mt-2" />
                        </div>

                        <div className="md:col-span-2">
                            <InputLabel htmlFor="notes" value="Notes" />
                            <textarea
                                id="notes"
                                className="mt-1 block w-full rounded-xl border-slate-200 focus:border-primary focus:ring-primary shadow-sm"
                                rows={2}
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                                placeholder="Additional details..."
                            />
                            <InputError message={errors.notes} className="mt-2" />
                        </div>
                    </div>

                    <div className="mt-8 flex items-center justify-end gap-3">
                        <SecondaryButton onClick={closeModal} type="button">
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton disabled={processing}>
                            {editingTransaction ? 'Update Transaction' : 'Record Transaction'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
