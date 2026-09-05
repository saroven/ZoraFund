import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    Plus,
    Download,
    Upload,
    ArrowUpRight,
    ArrowDownLeft,
    Edit2,
    Trash2,
    X,
    RefreshCw,
    Tag,
    FileText,
    Clock,
    Play,
    Pause,
    Zap
} from 'lucide-react';
import { useState, useEffect } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import DataView, { Column } from '@/Components/DataView';
import DatePicker from '@/Components/DatePicker';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import DangerButton from '@/Components/DangerButton';
import { formatCurrency, formatDisplayDate } from '@/lib/formatters';

interface Category {
    id: string;
    name: string;
    type: 'credit' | 'debit' | 'income' | 'expense' | 'transfer';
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

interface RecurringRule {
    id: string;
    account_id: string;
    to_account_id: string | null;
    category_id: string | null;
    type: 'credit' | 'debit' | 'transfer';
    amount: number;
    title: string;
    payee: string | null;
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    status: 'active' | 'paused';
    start_date: string;
    next_due_date: string;
    last_posted_at: string | null;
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
    recurringRules?: RecurringRule[];
    filters: any;
}

export default function Index({ transactions, accounts = [], categories = [], recurringRules = [], filters }: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isRecurringModalOpen, setIsRecurringModalOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('action') === 'create' || urlParams.get('create') === '1') {
            openCreateModal();
        }
    }, []);


    const matchCategoryType = (categoryType: string, formType: string) => {
        if (formType === 'credit' || formType === 'income') {
            return categoryType === 'income' || categoryType === 'credit';
        }
        if (formType === 'debit' || formType === 'expense') {
            return categoryType === 'expense' || categoryType === 'debit';
        }
        return true;
    };

    const handleSearch = (query: string) => {
        setSearch(query);
        router.get(route('transactions.index'), { ...filters, search: query }, { preserveState: true });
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
        is_recurring: false as boolean,
    });

    const categoryForm = useForm({
        name: '',
        type: 'debit',
        color: '#0f172a',
    });

    const ruleForm = useForm({
        account_id: accounts.length > 0 ? accounts[0].id : '',
        to_account_id: '',
        category_id: '',
        type: 'debit',
        amount: '',
        title: '',
        payee: '',
        frequency: 'monthly',
        status: 'active',
        start_date: new Date().toISOString().split('T')[0],
    });

    const submitRule = (e: React.FormEvent) => {
        e.preventDefault();
        ruleForm.post(route('recurring-rules.store'), {
            onSuccess: () => {
                ruleForm.reset();
            },
        });
    };

    const toggleRule = (ruleId: string) => {
        router.patch(route('recurring-rules.toggle', ruleId));
    };

    const postRuleNow = (ruleId: string) => {
        if (confirm('Post a transaction entry from this recurring schedule now?')) {
            router.post(route('recurring-rules.post-now', ruleId));
        }
    };

    const deleteRule = (ruleId: string) => {
        if (confirm('Delete this recurring schedule rule?')) {
            router.delete(route('recurring-rules.destroy', ruleId));
        }
    };

    const importForm = useForm({
        account_id: accounts.length > 0 ? accounts[0].id : '',
        csv_file: null as File | null,
    });

    const submitImport = (e: React.FormEvent) => {
        e.preventDefault();
        importForm.post(route('transactions.import'), {
            onSuccess: () => {
                importForm.reset();
                setIsImportModalOpen(false);
            },
        });
    };

    const deleteCategory = (categoryId: string) => {
        if (confirm('Are you sure you want to delete this custom category?')) {
            router.delete(route('categories.destroy', categoryId));
        }
    };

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
            is_recurring: tx.is_recurring || false,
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

    const isImportedTx = (tx: Transaction) => {
        return (
            tx.reference?.toLowerCase().includes('csv') ||
            (Array.isArray(tx.tags) && tx.tags.includes('csv-import'))
        );
    };

    // Columns Definition for DataView List Mode
    const columns: Column<Transaction>[] = [
        {
            key: 'transaction',
            header: 'Transaction',
            render: (tx) => (
                <div className="flex items-center gap-3">
                    <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center shrink-0">
                        {tx.type === 'credit' ? <ArrowDownLeft className="h-4 w-4 text-emerald-800" /> :
                         tx.type === 'transfer' ? <RefreshCw className="h-4 w-4 text-slate-900" /> : <ArrowUpRight className="h-4 w-4 text-slate-900" />}
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            <p className="text-xs font-bold text-slate-900">
                                {tx.type === 'transfer' ? (
                                    `Transfer to ${tx.to_account?.name || 'External Account'}`
                                ) : (
                                    tx.description || tx.payee || 'Transaction Record'
                                )}
                            </p>
                            {isImportedTx(tx) && (
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-slate-300 text-slate-800 bg-slate-100 shrink-0">
                                    IMPORTED
                                </span>
                            )}
                            {tx.is_recurring && (
                                <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-amber-300 text-amber-900 bg-amber-50 shrink-0">
                                    RECURRING
                                </span>
                            )}
                        </div>
                        {tx.reference && <p className="text-[10px] font-mono text-slate-500 mt-0.5">Ref: {tx.reference}</p>}
                    </div>
                </div>
            )
        },
        {
            key: 'category',
            header: 'Category',
            render: (tx) => (
                <span className="text-[11px] font-mono font-bold border border-slate-300 px-2 py-0.5 bg-background">
                    {tx.category?.name || 'General'}
                </span>
            )
        },
        {
            key: 'account',
            header: 'Account',
            render: (tx) => (
                <span className="text-xs font-mono font-semibold text-slate-900">{tx.account.name}</span>
            )
        },
        {
            key: 'date',
            header: 'Date',
            render: (tx) => (
                <span className="text-xs font-mono text-slate-500">
                    {formatDisplayDate(tx.transaction_date)}
                </span>
            )
        },
        {
            key: 'amount',
            header: 'Amount',
            align: 'right',
            render: (tx) => (
                <span className={`text-xs font-mono font-bold tabular-nums ${
                    tx.type === 'credit' ? 'text-emerald-800' : 'text-slate-900'
                }`}>
                    {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                </span>
            )
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (tx) => (
                <div className="flex items-center justify-end gap-1">
                    <button
                        type="button"
                        onClick={() => openEditModal(tx)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Edit Transaction"
                        aria-label={`Edit transaction ${tx.description || tx.payee || ''}`}
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                        type="button"
                        onClick={() => deleteTransaction(tx.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                        title="Delete Transaction"
                        aria-label={`Delete transaction ${tx.description || tx.payee || ''}`}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            )
        }
    ];

    // Card Renderer for DataView Grid Mode
    const renderTransactionCard = (tx: Transaction) => (
        <div className="border-2 border-slate-900 bg-white p-6 space-y-4 flex flex-col justify-between h-full">
            <div className="space-y-3">
                <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-3">
                        <div className="h-8 w-8 border border-slate-300 bg-background flex items-center justify-center shrink-0">
                            {tx.type === 'credit' ? <ArrowDownLeft className="h-4 w-4 text-emerald-800" /> :
                             tx.type === 'transfer' ? <RefreshCw className="h-4 w-4 text-slate-900" /> : <ArrowUpRight className="h-4 w-4 text-slate-900" />}
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <p className="text-xs font-bold text-slate-900 line-clamp-1">
                                    {tx.type === 'transfer' ? (
                                        `Transfer to ${tx.to_account?.name || 'External Account'}`
                                    ) : (
                                        tx.description || tx.payee || 'Transaction Record'
                                    )}
                                </p>
                                {isImportedTx(tx) && (
                                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-slate-300 text-slate-800 bg-slate-100 shrink-0">
                                        IMPORTED
                                    </span>
                                )}
                                {tx.is_recurring && (
                                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-amber-300 text-amber-900 bg-amber-50 shrink-0">
                                        RECURRING
                                    </span>
                                )}
                            </div>
                            <p className="text-[10px] font-mono text-slate-500 mt-0.5">{tx.account.name}</p>
                        </div>
                    </div>
                    <span className="text-[10px] font-mono font-bold border border-slate-300 px-2 py-0.5 bg-background">
                        {tx.category?.name || 'General'}
                    </span>
                </div>

                <div className="flex items-center justify-between font-mono text-xs pt-1">
                    <span className="text-slate-500">
                        {formatDisplayDate(tx.transaction_date)}
                    </span>
                    <span className={`text-sm font-bold tabular-nums ${tx.type === 'credit' ? 'text-emerald-800' : 'text-slate-900'}`}>
                        {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                    </span>
                </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2 font-mono text-xs">
                <button
                    onClick={() => openEditModal(tx)}
                    className="px-3 py-1 text-slate-700 hover:text-slate-900 border border-slate-300 hover:border-slate-900 transition-colors inline-flex items-center gap-1 cursor-pointer"
                >
                    <Edit2 className="h-3 w-3" />
                    <span>Edit</span>
                </button>
                <button
                    onClick={() => deleteTransaction(tx.id)}
                    className="px-3 py-1 text-slate-700 hover:text-rose-700 border border-slate-300 hover:border-rose-700 transition-colors inline-flex items-center gap-1 cursor-pointer"
                >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete</span>
                </button>
            </div>
        </div>
    );

    return (
        <AppLayout header="Transaction Stream">
            <Head title="Transaction Stream" />

            <div className="space-y-6">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">AUDITED LEDGER</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Transaction Stream</h2>
                    </div>
                    <div className="flex items-center gap-2 font-mono text-xs w-full sm:w-auto">
                        <PrimaryButton
                            onClick={openCreateModal}
                            className="flex-1 sm:flex-none justify-center gap-1.5"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Record Txn</span>
                        </PrimaryButton>
                        <button
                            onClick={() => setIsRecurringModalOpen(true)}
                            className="px-3 py-2.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-bold uppercase transition-colors inline-flex items-center justify-center cursor-pointer"
                            title="Automated transaction posting rules"
                        >
                            <Clock className="h-4 w-4 text-amber-700" />
                            <span className="hidden sm:inline ml-1.5">Automation ({recurringRules.length})</span>
                        </button>
                        <button
                            onClick={() => setIsCategoryModalOpen(true)}
                            className="px-3 py-2.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-bold uppercase transition-colors inline-flex items-center justify-center cursor-pointer"
                            title="Manage Categories"
                        >
                            <Tag className="h-4 w-4 text-slate-700" />
                            <span className="hidden sm:inline ml-1.5">+ Category</span>
                        </button>
                        <button
                            onClick={() => setIsImportModalOpen(true)}
                            className="px-3 py-2.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-bold uppercase transition-colors inline-flex items-center justify-center cursor-pointer"
                            title="Import CSV Ledger"
                        >
                            <Upload className="h-4 w-4 text-slate-500" />
                            <span className="hidden sm:inline ml-1.5">Import</span>
                        </button>
                        <button
                            onClick={() => window.location.href = route('transactions.export')}
                            className="px-3 py-2.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-bold uppercase transition-colors inline-flex items-center justify-center cursor-pointer"
                            title="Export CSV Ledger"
                        >
                            <Download className="h-4 w-4 text-slate-500" />
                            <span className="hidden sm:inline ml-1.5">Export</span>
                        </button>
                    </div>
                </div>

                {/* DataView Table & Grid Component */}
                <DataView<Transaction>
                    data={transactions.data}
                    columns={columns}
                    cardRenderer={renderTransactionCard}
                    keyExtractor={(tx) => tx.id}
                    subtitle="AUDITED ENTRIES"
                    title="Transaction Records"
                    searchable={true}
                    searchValue={search}
                    onSearchChange={handleSearch}
                    searchPlaceholder="Search description, payee, ref..."
                    emptyMessage="No records found matching your criteria."
                    pagination={{
                        current_page: transactions.current_page,
                        last_page: transactions.last_page,
                        links: transactions.links
                    }}
                    defaultView="list"
                    headerActions={
                        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                            <select
                                className="h-9 border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                value={filters.type || ''}
                                onChange={(e) => router.get(route('transactions.index'), { ...filters, type: e.target.value }, { preserveState: true })}
                            >
                                <option value="">All Types</option>
                                <option value="credit">Income</option>
                                <option value="debit">Expense</option>
                                <option value="transfer">Transfer</option>
                            </select>

                            <select
                                className="h-9 border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                value={filters.account_id || ''}
                                onChange={(e) => router.get(route('transactions.index'), { ...filters, account_id: e.target.value }, { preserveState: true })}
                            >
                                <option value="">All Accounts</option>
                                {accounts.map(acc => (
                                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                                ))}
                            </select>

                            <div className="flex items-center gap-1.5">
                                <DatePicker
                                    value={filters.date_from || ''}
                                    onChange={(val) => router.get(route('transactions.index'), { ...filters, date_from: val }, { preserveState: true })}
                                    placeholder="From Date"
                                    align="left"
                                    className="w-[155px] sm:w-[170px] shrink-0"
                                />
                                <span className="text-slate-400 font-mono text-xs px-0.5">–</span>
                                <DatePicker
                                    value={filters.date_to || ''}
                                    onChange={(val) => router.get(route('transactions.index'), { ...filters, date_to: val }, { preserveState: true })}
                                    placeholder="To Date"
                                    align="right"
                                    className="w-[155px] sm:w-[170px] shrink-0"
                                />
                                {(filters.date_from || filters.date_to || filters.type || filters.account_id) && (
                                    <button
                                        type="button"
                                        onClick={() => router.get(route('transactions.index'), {}, { preserveState: true })}
                                        className="h-9 px-2 border border-slate-300 bg-white hover:border-slate-900 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
                                        title="Clear All Filters"
                                        aria-label="Clear All Filters"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    }
                />

                {/* Create/Edit Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={submit} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">LEDGER ENTRY</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">
                                    {editingTransaction ? 'Edit Transaction Record' : 'Record New Transaction'}
                                </h2>
                            </div>
                            <button type="button" onClick={closeModal} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Type Tabs */}
                        <div className="flex border border-slate-900 text-xs font-mono">
                            <button
                                type="button"
                                onClick={() => setData('type', 'debit')}
                                aria-pressed={data.type === 'debit'}
                                className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                                    data.type === 'debit' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Expense
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('type', 'credit')}
                                aria-pressed={data.type === 'credit'}
                                className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                                    data.type === 'credit' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Income
                            </button>
                            <button
                                type="button"
                                onClick={() => setData('type', 'transfer')}
                                aria-pressed={data.type === 'transfer'}
                                className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                                    data.type === 'transfer' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Transfer
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="amount" value="Amount (BDT)" />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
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
                                    className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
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
                                        className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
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
                                        className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none"
                                        value={data.category_id}
                                        onChange={(e) => setData('category_id', e.target.value)}
                                    >
                                        <option value="">Select Category</option>
                                        {categories.filter(c => matchCategoryType(c.type, data.type)).map(cat => (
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

                            <div className="md:col-span-2 pt-2 border-t border-slate-100 flex items-center gap-2">
                                <input
                                    id="is_recurring"
                                    type="checkbox"
                                    checked={data.is_recurring}
                                    onChange={(e) => setData('is_recurring', e.target.checked)}
                                    className="h-4 w-4 text-slate-900 border-slate-300 rounded-none focus:ring-slate-900 cursor-pointer"
                                />
                                <label htmlFor="is_recurring" className="text-xs font-mono font-bold text-slate-700 cursor-pointer select-none">
                                    Flag as Recurring Transaction Entry
                                </label>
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
                                {editingTransaction ? 'Save Changes' : 'Record Transaction'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Manage & Add Custom Category Modal */}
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

                        {/* Existing Categories Grid */}
                        <div className="space-y-2 font-mono text-xs">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Existing User Categories</span>
                            <div className="max-h-48 overflow-y-auto space-y-2 border border-slate-200 p-3 bg-background">
                                {categories.length === 0 ? (
                                    <p className="text-slate-400 text-center py-3">No custom categories found.</p>
                                ) : (
                                    categories.map((cat) => (
                                        <div key={cat.id} className="flex items-center justify-between p-2 bg-white border border-slate-200">
                                            <div className="flex items-center gap-2">
                                                <span className={`text-[10px] font-bold px-1.5 py-0.5 border ${
                                                    cat.type === 'credit' ? 'border-emerald-300 text-emerald-800 bg-emerald-50' : 'border-slate-300 text-slate-700 bg-slate-50'
                                                }`}>
                                                    {cat.type === 'credit' ? 'Income' : 'Expense'}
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

                        {/* Create New Category Form */}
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
                                        placeholder="e.g. Freelance Income, Subscriptions"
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
                                        <option value="debit">Expense</option>
                                        <option value="credit">Income</option>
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

                {/* Import CSV Modal */}
                <Modal show={isImportModalOpen} onClose={() => setIsImportModalOpen(false)} maxWidth="md">
                    <form onSubmit={submitImport} className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">DATA INGESTION</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">Import CSV Ledger</h3>
                            </div>
                            <button type="button" onClick={() => setIsImportModalOpen(false)} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close import modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-4 font-mono text-xs">
                            {/* Account Dropdown Select */}
                            <div>
                                <InputLabel htmlFor="import_account" value="Target Account" />
                                <select
                                    id="import_account"
                                    className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                    value={importForm.data.account_id}
                                    onChange={(e) => importForm.setData('account_id', e.target.value)}
                                    required
                                >
                                    {accounts.map((acc) => (
                                        <option key={acc.id} value={acc.id}>
                                            {acc.name} ({acc.type.toUpperCase()})
                                        </option>
                                    ))}
                                </select>
                                <InputError message={importForm.errors.account_id} className="mt-1.5" />
                            </div>

                            {/* CSV File Input */}
                            <div>
                                <InputLabel htmlFor="csv_file" value="Upload CSV File" />
                                <input
                                    id="csv_file"
                                    type="file"
                                    accept=".csv,.txt"
                                    onChange={(e) => importForm.setData('csv_file', e.target.files ? e.target.files[0] : null)}
                                    className="w-full mt-1 border border-slate-300 bg-background p-2 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                    required
                                />
                                <InputError message={importForm.errors.csv_file} className="mt-1.5" />
                            </div>

                            {/* Expected Format Helper Box */}
                            <div className="p-3.5 border border-slate-200 bg-background space-y-2">
                                <div className="flex items-center justify-between font-bold text-slate-700">
                                    <div className="flex items-center gap-1.5">
                                        <FileText className="h-3.5 w-3.5 text-slate-500" />
                                        <span>Expected CSV Format:</span>
                                    </div>
                                    <a
                                        href={route('transactions.sample-csv')}
                                        className="text-[10px] text-slate-900 border border-slate-300 px-2 py-0.5 bg-white hover:border-slate-900 font-mono uppercase font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <Download className="h-3 w-3" />
                                        <span>Sample Template</span>
                                    </a>
                                </div>
                                <p className="text-[11px] text-slate-500 leading-relaxed">
                                    Column 1: <strong className="text-slate-900">Date</strong> (YYYY-MM-DD)<br />
                                    Column 2: <strong className="text-slate-900">Description</strong><br />
                                    Column 3: <strong className="text-slate-900">Amount</strong> (e.g. 5000)<br />
                                    Column 4: <strong className="text-slate-900">Type</strong> (credit or debit)
                                </p>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton
                                type="button"
                                onClick={() => setIsImportModalOpen(false)}
                            >
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton
                                type="submit"
                                disabled={importForm.processing}
                                className="inline-flex items-center gap-1.5"
                            >
                                <Upload className="h-3.5 w-3.5" />
                                <span>Upload & Import</span>
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>
                {/* Automated Transaction Rules Modal */}
                <Modal show={isRecurringModalOpen} onClose={() => setIsRecurringModalOpen(false)} maxWidth="2xl">
                    <div className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">AUTOMATION SCHEDULES</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">Automated Transaction Rules</h3>
                            </div>
                            <button type="button" onClick={() => setIsRecurringModalOpen(false)} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close automation rules modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {/* Existing Recurring Rules List */}
                        <div className="space-y-3 font-mono text-xs">
                            <div className="flex items-center justify-between">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Active & Paused Schedules ({recurringRules.length})</span>
                            </div>

                            <div className="max-h-64 overflow-y-auto space-y-2 border border-slate-200 p-3 bg-background">
                                {recurringRules.length === 0 ? (
                                    <div className="text-center py-6 text-slate-400 space-y-1">
                                        <Clock className="h-6 w-6 mx-auto text-slate-300" />
                                        <p>No automated transaction rules created yet.</p>
                                        <p className="text-[11px] text-slate-400 font-sans">Add salaries or repeating transfers below to automate postings. For bills & subscriptions, use <Link href={route('subscriptions.index')} className="underline font-bold text-slate-600 hover:text-slate-900">Subscriptions & Bills</Link>.</p>
                                    </div>
                                ) : (
                                    recurringRules.map((rule) => (
                                        <div key={rule.id} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-white border border-slate-200 gap-3">
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 uppercase tracking-wider border ${
                                                        rule.status === 'paused'
                                                            ? 'border-slate-300 text-slate-500 bg-slate-100'
                                                            : 'border-amber-300 text-amber-900 bg-amber-50'
                                                    }`}>
                                                        {rule.status === 'paused' ? 'PAUSED' : rule.frequency.toUpperCase()}
                                                    </span>
                                                    <span className="font-bold text-slate-900 text-sm font-sans">{rule.title}</span>
                                                </div>
                                                <div className="text-[11px] text-slate-500 flex items-center gap-3">
                                                    <span>Account: <strong className="text-slate-700">{rule.account?.name}</strong></span>
                                                    {rule.category && <span>Category: <strong className="text-slate-700">{rule.category.name}</strong></span>}
                                                    <span>Next Due: <strong className="text-slate-900">{new Date(rule.next_due_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</strong></span>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3 shrink-0 justify-between sm:justify-end">
                                                <span className={`font-bold text-sm tabular-nums ${rule.type === 'credit' ? 'text-emerald-800' : 'text-slate-900'}`}>
                                                    {rule.type === 'credit' ? '+' : '-'}{formatCurrency(rule.amount)}
                                                </span>

                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleRule(rule.id)}
                                                        className={`px-2 py-1 border text-[10px] uppercase font-bold transition-colors cursor-pointer inline-flex items-center gap-1 ${
                                                            rule.status === 'paused'
                                                                ? 'border-emerald-300 text-emerald-800 bg-emerald-50 hover:bg-emerald-100'
                                                                : 'border-amber-300 text-amber-900 bg-amber-50 hover:bg-amber-100'
                                                        }`}
                                                        title={rule.status === 'paused' ? 'Resume Auto-Posting' : 'Pause Auto-Posting'}
                                                        aria-label={rule.status === 'paused' ? `Resume auto-posting for ${rule.title}` : `Pause auto-posting for ${rule.title}`}
                                                    >
                                                        {rule.status === 'paused' ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
                                                        <span>{rule.status === 'paused' ? 'Resume' : 'Pause'}</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => postRuleNow(rule.id)}
                                                        className="px-2 py-1 border border-slate-900 bg-slate-900 text-white text-[10px] uppercase font-bold hover:bg-slate-800 transition-colors cursor-pointer inline-flex items-center gap-1"
                                                        title="Post Entry Now"
                                                        aria-label={`Post entry now for ${rule.title}`}
                                                    >
                                                        <Zap className="h-3 w-3" />
                                                        <span>Post Now</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => deleteRule(rule.id)}
                                                        className="p-1 text-slate-400 hover:text-rose-700 transition-colors cursor-pointer"
                                                        title="Delete Schedule Rule"
                                                        aria-label={`Delete schedule rule ${rule.title}`}
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Create New Recurring Rule Form */}
                        <form onSubmit={submitRule} className="space-y-4 font-mono text-xs pt-4 border-t border-slate-200">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Add New Scheduled Rule</span>

                                {/* Type Selector Tabs */}
                                <div className="flex border border-slate-900 text-xs font-mono w-full sm:w-auto">
                                    <button
                                        type="button"
                                        onClick={() => ruleForm.setData('type', 'debit')}
                                        aria-pressed={ruleForm.data.type === 'debit'}
                                        className={`px-3 py-1 font-bold uppercase transition-colors cursor-pointer ${
                                            ruleForm.data.type === 'debit' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                        }`}
                                    >
                                        Expense
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => ruleForm.setData('type', 'credit')}
                                        aria-pressed={ruleForm.data.type === 'credit'}
                                        className={`px-3 py-1 font-bold uppercase transition-colors cursor-pointer ${
                                            ruleForm.data.type === 'credit' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                        }`}
                                    >
                                        Income
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => ruleForm.setData('type', 'transfer')}
                                        aria-pressed={ruleForm.data.type === 'transfer'}
                                        className={`px-3 py-1 font-bold uppercase transition-colors cursor-pointer ${
                                            ruleForm.data.type === 'transfer' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                        }`}
                                    >
                                        Transfer
                                    </button>
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <InputLabel htmlFor="rule_title" value="Schedule Title" />
                                    <TextInput
                                        id="rule_title"
                                        type="text"
                                        className="w-full mt-1"
                                        value={ruleForm.data.title}
                                        onChange={(e) => ruleForm.setData('title', e.target.value)}
                                        placeholder="e.g. Netflix Subscription, Office Rent"
                                        required
                                    />
                                </div>

                                <div>
                                    <InputLabel htmlFor="rule_amount" value="Amount (BDT)" />
                                    <TextInput
                                        id="rule_amount"
                                        type="number"
                                        step="0.01"
                                        className="w-full mt-1"
                                        value={ruleForm.data.amount}
                                        onChange={(e) => ruleForm.setData('amount', e.target.value)}
                                        placeholder="0.00"
                                        required
                                    />
                                </div>

                                <div>
                                    <InputLabel htmlFor="rule_account" value={ruleForm.data.type === 'transfer' ? 'From Account' : 'Account'} />
                                    <select
                                        id="rule_account"
                                        className="w-full mt-1 border border-slate-300 bg-background px-3 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                        value={ruleForm.data.account_id}
                                        onChange={(e) => ruleForm.setData('account_id', e.target.value)}
                                        required
                                    >
                                        {accounts.map((acc) => (
                                            <option key={acc.id} value={acc.id}>{acc.name}</option>
                                        ))}
                                    </select>
                                </div>

                                {ruleForm.data.type === 'transfer' ? (
                                    <div>
                                        <InputLabel htmlFor="rule_to_account" value="To Account" />
                                        <select
                                            id="rule_to_account"
                                            className="w-full mt-1 border border-slate-300 bg-background px-3 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                            value={ruleForm.data.to_account_id}
                                            onChange={(e) => ruleForm.setData('to_account_id', e.target.value)}
                                            required
                                        >
                                            <option value="">Select Destination</option>
                                            {accounts.filter(acc => acc.id !== ruleForm.data.account_id).map((acc) => (
                                                <option key={acc.id} value={acc.id}>{acc.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                ) : (
                                    <div>
                                        <InputLabel htmlFor="rule_category" value="Category" />
                                        <select
                                            id="rule_category"
                                            className="w-full mt-1 border border-slate-300 bg-background px-3 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                            value={ruleForm.data.category_id}
                                            onChange={(e) => ruleForm.setData('category_id', e.target.value)}
                                        >
                                            <option value="">Select Category</option>
                                            {categories.filter(c => matchCategoryType(c.type, ruleForm.data.type)).map((cat) => (
                                                <option key={cat.id} value={cat.id}>{cat.name}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                <div>
                                    <InputLabel htmlFor="rule_frequency" value="Recurrence Frequency" />
                                    <select
                                        id="rule_frequency"
                                        className="w-full mt-1 border border-slate-300 bg-background px-3 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                        value={ruleForm.data.frequency}
                                        onChange={(e) => ruleForm.setData('frequency', e.target.value as any)}
                                    >
                                        <option value="daily">Daily Interval</option>
                                        <option value="weekly">Weekly Interval</option>
                                        <option value="monthly">Monthly Interval</option>
                                        <option value="yearly">Yearly Interval</option>
                                    </select>
                                </div>

                                <div>
                                    <InputLabel htmlFor="rule_start_date" value="First Payment Date" />
                                    <TextInput
                                        id="rule_start_date"
                                        type="date"
                                        className="w-full mt-1 cursor-pointer"
                                        value={ruleForm.data.start_date}
                                        onChange={(e) => ruleForm.setData('start_date', e.target.value)}
                                        onClick={(e) => (e.target as HTMLInputElement).showPicker?.()}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="pt-2 flex items-center justify-end gap-3">
                                <PrimaryButton
                                    type="submit"
                                    disabled={ruleForm.processing}
                                    className="inline-flex items-center gap-1.5"
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>Create Schedule Rule</span>
                                </PrimaryButton>
                            </div>
                        </form>
                    </div>
                </Modal>
            </div>
        </AppLayout>
    );
}
