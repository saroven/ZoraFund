import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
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
    Paperclip,
    ExternalLink,
    Lock,
    ChevronDown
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
import CategoryModal from '@/Components/CategoryModal';
import ConfirmDialog from '@/Components/ConfirmDialog';
import TransactionTimeline from '@/Components/Transactions/TransactionTimeline';
import { MotionDrawer } from '@/Components/Motion/MotionDrawer';
import { MotionSegmentedControl } from '@/Components/Motion/MotionSegmentedControl';
import { MotionAccordion } from '@/Components/Motion/MotionPrimitives';
import { formatDisplayDate } from '@/lib/formatters';
import { useCurrency } from '@/hooks/useCurrency';

interface Category {
    id: string;
    name: string;
    type: 'credit' | 'debit' | 'income' | 'expense' | 'transfer';
    color: string | null;
    is_system?: boolean;
}

interface Account {
    id: string;
    name: string;
    type: string;
    currency?: string;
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
    metadata?: {
        receipt_path?: string;
        receipt_url?: string;
        receipt_mime?: string;
        receipt_size?: number;
        receipt_uploaded_at?: string;
    } | null;
    account: Account;
    to_account: Account | null;
    category: Category | null;
}

interface TransactionSummary {
    inflow: number;
    outflow: number;
    net: number;
    total_count: number;
    period_label: string;
    counts: {
        all: number;
        debit: number;
        credit: number;
        transfer: number;
        recurring: number;
    };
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
    customCategories?: Category[];
    summary?: TransactionSummary;
    filters: any;
    allTags?: string[];
    receiptUploadsEnabled?: boolean;
}

const parseTagInput = (input: string): string[] =>
    input.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean).filter((t, i, arr) => arr.indexOf(t) === i);

export default function Index({ transactions, accounts = [], categories = [], customCategories: propCustomCategories, summary, filters, allTags = [], receiptUploadsEnabled: propReceiptUploadsEnabled }: Props) {
    const { currency, symbol, format } = useCurrency();
    const pageProps = usePage().props as any;
    const customCategories: Category[] = propCustomCategories || pageProps.customCategories || [];
    const receiptUploadsEnabled = propReceiptUploadsEnabled ?? pageProps.receiptUploadsEnabled ?? false;
    const [search, setSearch] = useState(filters.search || '');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
    const [viewingReceipt, setViewingReceipt] = useState<{
        url: string;
        mime?: string | null;
        description: string;
    } | null>(null);
    const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
    const [viewStyle, setViewStyle] = useState<'timeline' | 'table'>('timeline');
    const [showMoreOptions, setShowMoreOptions] = useState(false);
    const [confirmAction, setConfirmAction] = useState<{
        title: string;
        message: string;
        confirmLabel: string;
        tone: 'danger' | 'primary';
        onConfirm: () => void;
    } | null>(null);

    const activeTab = filters.is_recurring ? 'recurring' : (filters.type || 'all');
    const activeTags: string[] = Array.isArray(filters.tags) ? filters.tags : (filters.tag ? [filters.tag] : []);

    const handleTabClick = (tabKey: string) => {
        const nextFilters = { ...filters };
        delete nextFilters.page;

        if (tabKey === 'all') {
            delete nextFilters.type;
            delete nextFilters.is_recurring;
        } else if (tabKey === 'recurring') {
            delete nextFilters.type;
            nextFilters.is_recurring = '1';
        } else {
            delete nextFilters.is_recurring;
            nextFilters.type = tabKey;
        }

        router.get(route('transactions.index'), nextFilters, { preserveState: true, replace: true });
    };

    const handleTagToggle = (tag: string) => {
        const nextFilters = { ...filters };
        delete nextFilters.page;
        delete nextFilters.tag;

        const current = activeTags.includes(tag)
            ? activeTags.filter((t) => t !== tag)
            : [...activeTags, tag];

        if (current.length === 0) {
            delete nextFilters.tags;
        } else {
            nextFilters.tags = current;
        }

        router.get(route('transactions.index'), nextFilters, { preserveState: true, replace: true });
    };

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('action') === 'create' || urlParams.get('create') === '1') {
            openCreateModal();
        }
    }, []);

    // 300ms Debounce search filter updates to prevent sending Inertia requests on every keystroke
    useEffect(() => {
        const currentFilterSearch = filters.search || '';
        if (search === currentFilterSearch) return;

        const timer = setTimeout(() => {
            const nextFilters = { ...filters };
            delete nextFilters.page;
            if (search.trim()) {
                nextFilters.search = search.trim();
            } else {
                delete nextFilters.search;
            }
            router.get(route('transactions.index'), nextFilters, { preserveState: true, replace: true });
        }, 300);

        return () => clearTimeout(timer);
    }, [search]);

    const matchCategoryType = (categoryType: string, formType: string) => {
        if (formType === 'credit' || formType === 'income') {
            return categoryType === 'income' || categoryType === 'credit';
        }
        if (formType === 'debit' || formType === 'expense') {
            return categoryType === 'expense' || categoryType === 'debit';
        }
        return true;
    };

    const updateFilter = (key: string, value: string) => {
        const nextFilters: Record<string, any> = { ...filters };
        delete nextFilters.page;
        if (value) {
            nextFilters[key] = value;
        } else {
            delete nextFilters[key];
        }
        router.get(route('transactions.index'), nextFilters, { preserveState: true });
    };

    const clearAllFilters = () => {
        setSearch('');
        router.get(route('transactions.index'), {}, { preserveState: true });
    };

    const handleSearch = (query: string) => {
        setSearch(query);
    };

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors, transform } = useForm({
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
        tags: '',
        receipt: null as File | null,
    });

    transform((formData) => ({
        ...formData,
        tags: parseTagInput(formData.tags),
    }));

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

    const handleTypeChange = (newType: 'debit' | 'credit' | 'transfer') => {
        setData((prev) => {
            const updated = { ...prev, type: newType };
            if (newType === 'transfer') {
                updated.category_id = '';
                updated.payee = '';
                if (!updated.to_account_id || updated.to_account_id === updated.account_id) {
                    const destination = accounts.find((a) => a.id !== updated.account_id);
                    if (destination) updated.to_account_id = destination.id;
                }
            } else {
                updated.to_account_id = '';
            }
            return updated;
        });
    };

    const openCreateModal = (initialType?: 'debit' | 'credit' | 'transfer' | React.MouseEvent) => {
        reset();
        clearErrors();
        setEditingTransaction(null);
        const resolvedType: 'debit' | 'credit' | 'transfer' = (initialType === 'credit' || initialType === 'transfer') ? initialType : 'debit';
        const sourceAcc = accounts.length > 0 ? accounts[0].id : '';
        const destAcc = accounts.length > 1 ? accounts[1].id : '';
        setData({
            account_id: sourceAcc,
            to_account_id: resolvedType === 'transfer' ? destAcc : '',
            category_id: '',
            type: resolvedType,
            amount: '',
            description: '',
            payee: '',
            transaction_date: new Date().toISOString().split('T')[0],
            reference: '',
            notes: '',
            tags: '',
            receipt: null,
        });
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
            tags: Array.isArray(tx.tags) ? tx.tags.join(', ') : '',
            receipt: null,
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
            if (data.receipt) {
                transform((formData) => ({
                    ...formData,
                    _method: 'put',
                    tags: parseTagInput(formData.tags),
                }));
                post(route('transactions.update', editingTransaction.id), {
                    forceFormData: true,
                    onSuccess: () => closeModal(),
                });
            } else {
                transform((formData) => ({
                    ...formData,
                    tags: parseTagInput(formData.tags),
                }));
                put(route('transactions.update', editingTransaction.id), {
                    onSuccess: () => closeModal(),
                });
            }
        } else {
            transform((formData) => ({
                ...formData,
                tags: parseTagInput(formData.tags),
            }));
            post(route('transactions.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const deleteTransaction = (id: string) => {
        setConfirmAction({
            title: 'Delete Transaction',
            message: 'Are you sure you want to delete this transaction? This will update your account balance.',
            confirmLabel: 'Delete',
            tone: 'danger',
            onConfirm: () => {
                destroy(route('transactions.destroy', id));
                if (selectedTransaction?.id === id) setSelectedTransaction(null);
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
                            {tx.metadata?.receipt_url && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setViewingReceipt({
                                            url: tx.metadata!.receipt_url!,
                                            mime: tx.metadata?.receipt_mime,
                                            description: tx.description || tx.payee || 'Transaction Receipt',
                                        });
                                    }}
                                    className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-sky-300 text-sky-900 bg-sky-50 hover:bg-sky-100 transition-colors shrink-0 cursor-pointer"
                                    title="View attached receipt"
                                >
                                    <Paperclip className="h-2.5 w-2.5" />
                                    <span>RECEIPT</span>
                                </button>
                            )}
                        </div>
                        {tx.reference && <p className="text-[10px] font-mono text-slate-500 mt-0.5">Ref: {tx.reference}</p>}
                        {Array.isArray(tx.tags) && tx.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                                {tx.tags.map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); handleTagToggle(t); }}
                                        className={`text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border transition-colors cursor-pointer ${
                                            activeTags.includes(t)
                                                ? 'border-slate-900 bg-slate-900 text-white'
                                                : 'border-slate-300 text-slate-800 bg-slate-100 hover:border-slate-900'
                                        }`}
                                    >
                                        #{t}
                                    </button>
                                ))}
                            </div>
                        )}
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
                <span className="text-xs font-mono font-semibold text-slate-900">{tx.account?.name || '—'}</span>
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
                    {tx.type === 'credit' ? '+' : '-'}{format(tx.amount, tx.account?.currency)}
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
        <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-6 space-y-4 flex flex-col justify-between h-full">
            <div className="space-y-3">
                <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0">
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
                                {tx.metadata?.receipt_url && (
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setViewingReceipt({
                                                url: tx.metadata!.receipt_url!,
                                                mime: tx.metadata?.receipt_mime,
                                                description: tx.description || tx.payee || 'Transaction Receipt',
                                            });
                                        }}
                                        className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border border-sky-300 text-sky-900 bg-sky-50 hover:bg-sky-100 transition-colors shrink-0 cursor-pointer"
                                        title="View attached receipt"
                                    >
                                        <Paperclip className="h-2.5 w-2.5" />
                                        <span>RECEIPT</span>
                                    </button>
                                )}
                            </div>
                            <p className="text-[10px] font-mono text-slate-500 mt-0.5">{tx.account?.name || '—'}</p>
                            {Array.isArray(tx.tags) && tx.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                    {tx.tags.map((t) => (
                                        <button
                                            key={t}
                                            type="button"
                                            onClick={(e) => { e.stopPropagation(); handleTagToggle(t); }}
                                            className={`text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 border transition-colors cursor-pointer ${
                                                activeTags.includes(t)
                                                    ? 'border-slate-900 bg-slate-900 text-white'
                                                    : 'border-slate-300 text-slate-800 bg-slate-100 hover:border-slate-900'
                                            }`}
                                        >
                                            #{t}
                                        </button>
                                    ))}
                                </div>
                            )}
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
                        {tx.type === 'credit' ? '+' : '-'}{format(tx.amount, tx.account?.currency)}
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
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Activity</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Transactions</h2>
                    </div>
                    <div className="flex items-center gap-2 text-xs w-full sm:w-auto">
                        <PrimaryButton
                            onClick={openCreateModal}
                            className="flex-1 sm:flex-none justify-center gap-1.5"
                        >
                            <Plus className="h-4 w-4" />
                            <span>Record Transaction</span>
                        </PrimaryButton>
                        <button
                            type="button"
                            onClick={() => setIsCategoryModalOpen(true)}
                            className="px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 font-semibold transition-colors inline-flex items-center justify-center cursor-pointer"
                            title="Manage Categories"
                        >
                            <Tag className="h-4 w-4 text-slate-600" />
                            <span className="hidden sm:inline ml-1.5">Categories</span>
                        </button>
                        <button
                            onClick={() => setIsImportModalOpen(true)}
                            className="px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 font-semibold transition-colors inline-flex items-center justify-center cursor-pointer"
                            title="Import CSV"
                        >
                            <Upload className="h-4 w-4 text-slate-500" />
                            <span className="hidden sm:inline ml-1.5">Import</span>
                        </button>
                        <button
                            onClick={() => window.location.href = route('transactions.export', { _query: filters })}
                            className="px-3 py-2 rounded-lg bg-white border border-slate-200 hover:border-slate-300 text-slate-700 hover:text-slate-900 font-semibold transition-colors inline-flex items-center justify-center cursor-pointer"
                            title="Export CSV"
                        >
                            <Download className="h-4 w-4 text-slate-500" />
                            <span className="hidden sm:inline ml-1.5">Export</span>
                        </button>
                    </div>
                </div>

                {/* Top 4-KPI Cashflow Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Total Cash Inflow
                        </span>
                        <p className="text-xl sm:text-3xl font-bold text-emerald-700 tabular-nums truncate">
                            +{format(summary?.inflow || 0)}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            {summary?.period_label || 'Current Period'} Credits
                        </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Total Cash Outflow
                        </span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            -{format(summary?.outflow || 0)}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            {summary?.period_label || 'Current Period'} Debits
                        </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Net Cashflow
                        </span>
                        <p className={`text-xl sm:text-3xl font-bold tabular-nums truncate ${(summary?.net || 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {(summary?.net || 0) >= 0 ? '+' : ''}{format(summary?.net || 0)}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            Net Cash Position
                        </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Transactions
                        </span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {summary?.total_count ?? transactions.data.length}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            Recorded Entries
                        </span>
                    </div>
                </div>

                {/* Detached Status / Type Filter Tabs Bar */}
                <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <MotionSegmentedControl
                        layoutId="transactions-type-pill"
                        value={activeTab}
                        onChange={(key) => handleTabClick(key)}
                        options={[
                            { key: 'all', label: `All (${summary?.counts?.all ?? transactions.data.length})` },
                            { key: 'debit', label: `Expenses (${summary?.counts?.debit ?? 0})` },
                            { key: 'credit', label: `Income (${summary?.counts?.credit ?? 0})` },
                            { key: 'transfer', label: `Transfers (${summary?.counts?.transfer ?? 0})` },
                            { key: 'recurring', label: `Recurring (${summary?.counts?.recurring ?? 0})` },
                        ]}
                    />
                    <MotionSegmentedControl
                        layoutId="transactions-view-pill"
                        size="sm"
                        value={viewStyle}
                        onChange={setViewStyle}
                        options={[
                            { key: 'timeline', label: 'Timeline' },
                            { key: 'table', label: 'Table' },
                        ]}
                    />
                </div>

                {viewStyle === 'timeline' ? (
                    <div className="space-y-4">
                        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => handleSearch(e.target.value)}
                                placeholder="Search description, payee, ref..."
                                className="h-9 w-full sm:w-64 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:bg-white focus:border-slate-900 focus:outline-none"
                            />
                            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                                <select
                                    className="form-select-sm"
                                    value={filters.account_id || ''}
                                    onChange={(e) => updateFilter('account_id', e.target.value)}
                                >
                                    <option value="">All Accounts</option>
                                    {accounts.map(acc => (
                                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                                    ))}
                                </select>
                                {allTags.length > 0 && (
                                    <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs no-scrollbar flex-nowrap">
                                        {allTags.map((t) => (
                                            <button
                                                key={t}
                                                type="button"
                                                onClick={() => handleTagToggle(t)}
                                                className={`px-3 py-1.5 font-bold uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                                    activeTags.includes(t)
                                                        ? 'border-slate-900 bg-slate-900 text-white'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                                                }`}
                                            >
                                                #{t}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <div className="flex items-center gap-1.5">
                                    <DatePicker
                                        value={filters.date_from || ''}
                                        onChange={(val) => updateFilter('date_from', val)}
                                        placeholder="From Date"
                                        align="left"
                                        className="w-[155px] sm:w-[170px] shrink-0"
                                    />
                                    <span className="text-slate-400 font-mono text-xs px-0.5">–</span>
                                    <DatePicker
                                        value={filters.date_to || ''}
                                        onChange={(val) => updateFilter('date_to', val)}
                                        placeholder="To Date"
                                        align="right"
                                        className="w-[155px] sm:w-[170px] shrink-0"
                                    />
                                    {(filters.date_from || filters.date_to || filters.type || filters.account_id || filters.is_recurring || activeTags.length > 0 || search) && (
                                        <button
                                            type="button"
                                            onClick={clearAllFilters}
                                            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-sans font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 cursor-pointer"
                                        >
                                            Clear
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        <TransactionTimeline
                            transactions={transactions.data}
                            onSelect={setSelectedTransaction}
                        />

                        {transactions.last_page > 1 && (
                            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex items-center justify-between text-xs shadow-xs">
                                <span className="text-slate-500">
                                    Page <strong className="text-slate-900">{transactions.current_page}</strong> of <strong className="text-slate-900">{transactions.last_page}</strong>
                                </span>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={transactions.current_page === 1}
                                        onClick={() => transactions.links?.[0]?.url && router.get(transactions.links[0].url, {}, { preserveState: true })}
                                        className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                    >
                                        Previous
                                    </button>
                                    <button
                                        type="button"
                                        disabled={transactions.current_page === transactions.last_page}
                                        onClick={() => {
                                            const nextLink = transactions.links?.[transactions.links.length - 1];
                                            if (nextLink?.url) router.get(nextLink.url, {}, { preserveState: true });
                                        }}
                                        className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                ) : (
                    /* DataView Table & Grid Component */
                <DataView<Transaction>
                    data={transactions.data}
                    columns={columns}
                    cardRenderer={renderTransactionCard}
                    keyExtractor={(tx) => tx.id}
                    subtitle="Recent Entries"
                    title="Transaction Records"
                    onRowClick={(tx) => setSelectedTransaction(tx)}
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
                                className="form-select-sm"
                                value={filters.account_id || ''}
                                onChange={(e) => updateFilter('account_id', e.target.value)}
                            >
                                <option value="">All Accounts</option>
                                {accounts.map(acc => (
                                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                                ))}
                            </select>

                            <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs no-scrollbar flex-nowrap">
                                {allTags.map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => handleTagToggle(t)}
                                        className={`px-3 py-1.5 font-bold uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                            activeTags.includes(t)
                                                ? 'border-slate-900 bg-slate-900 text-white'
                                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                                        }`}
                                    >
                                        #{t}
                                    </button>
                                ))}
                            </div>

                            <div className="flex items-center gap-1.5">
                                <DatePicker
                                    value={filters.date_from || ''}
                                    onChange={(val) => updateFilter('date_from', val)}
                                    placeholder="From Date"
                                    align="left"
                                    className="w-[155px] sm:w-[170px] shrink-0"
                                />
                                <span className="text-slate-400 font-mono text-xs px-0.5">–</span>
                                <DatePicker
                                    value={filters.date_to || ''}
                                    onChange={(val) => updateFilter('date_to', val)}
                                    placeholder="To Date"
                                    align="right"
                                    className="w-[155px] sm:w-[170px] shrink-0"
                                />
                                {(filters.date_from || filters.date_to || filters.type || filters.account_id || filters.is_recurring || activeTags.length > 0 || search) && (
                                    <button
                                        type="button"
                                        onClick={clearAllFilters}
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
                )}

                {/* Create/Edit Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={submit} className="p-8 space-y-6 bg-white font-sans">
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
                                onClick={() => handleTypeChange('debit')}
                                aria-pressed={data.type === 'debit'}
                                className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                                    data.type === 'debit' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Expense
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTypeChange('credit')}
                                aria-pressed={data.type === 'credit'}
                                className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                                    data.type === 'credit' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Income
                            </button>
                            <button
                                type="button"
                                onClick={() => handleTypeChange('transfer')}
                                aria-pressed={data.type === 'transfer'}
                                className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                                    data.type === 'transfer' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                }`}
                            >
                                Transfer
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Amount Input */}
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="amount" value={`Amount (${currency})`} />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">{symbol}</span>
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

                            {/* Account Routing Row */}
                            {data.type === 'transfer' ? (
                                <>
                                    <div>
                                        <InputLabel htmlFor="account_id" value="From Account (Source)" />
                                        <select
                                            id="account_id"
                                            className="form-select"
                                            value={data.account_id}
                                            onChange={(e) => {
                                                const newFrom = e.target.value;
                                                setData((prev) => ({
                                                    ...prev,
                                                    account_id: newFrom,
                                                    to_account_id: prev.to_account_id === newFrom
                                                        ? (accounts.find((a) => a.id !== newFrom)?.id || '')
                                                        : prev.to_account_id,
                                                }));
                                            }}
                                            required
                                        >
                                            <option value="">Select Source Account</option>
                                            {accounts.map(acc => (
                                                <option key={acc.id} value={acc.id}>{acc.name} ({acc.type})</option>
                                            ))}
                                        </select>
                                        <InputError message={errors.account_id} className="mt-1.5" />
                                    </div>

                                    <div>
                                        <InputLabel htmlFor="to_account_id" value="To Account (Destination)" />
                                        <select
                                            id="to_account_id"
                                            className="form-select"
                                            value={data.to_account_id}
                                            onChange={(e) => setData('to_account_id', e.target.value)}
                                            required
                                        >
                                            <option value="">Select Destination Account</option>
                                            {accounts.filter(acc => acc.id !== data.account_id).map(acc => (
                                                <option key={acc.id} value={acc.id}>{acc.name} ({acc.type})</option>
                                            ))}
                                        </select>
                                        <InputError message={errors.to_account_id} className="mt-1.5" />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <InputLabel
                                            htmlFor="account_id"
                                            value={data.type === 'credit' ? 'Deposit To Account' : 'Payment Source Account'}
                                        />
                                        <select
                                            id="account_id"
                                            className="form-select"
                                            value={data.account_id}
                                            onChange={(e) => setData('account_id', e.target.value)}
                                            required
                                        >
                                            <option value="">Select Account</option>
                                            {accounts.map(acc => (
                                                <option key={acc.id} value={acc.id}>{acc.name} ({acc.type})</option>
                                            ))}
                                        </select>
                                        <InputError message={errors.account_id} className="mt-1.5" />
                                    </div>

                                    <div>
                                        <div className="flex items-center justify-between">
                                            <InputLabel
                                                htmlFor="category_id"
                                                value={data.type === 'credit' ? 'Income Category' : 'Expense Category'}
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setIsCategoryModalOpen(true)}
                                                className="text-[11px] font-mono font-bold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer transition-colors"
                                            >
                                                <Plus className="h-3 w-3" />
                                                <span>New Category</span>
                                            </button>
                                        </div>
                                        <select
                                            id="category_id"
                                            className="form-select"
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
                                </>
                            )}

                            {/* Description (Contextual Placeholder) */}
                            <div className="md:col-span-2">
                                <InputLabel
                                    htmlFor="description"
                                    value={data.type === 'transfer' ? 'Transfer Description / Note' : 'Description'}
                                />
                                <TextInput
                                    id="description"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.description}
                                    onChange={(e) => setData('description', e.target.value)}
                                    placeholder={
                                        data.type === 'transfer'
                                            ? 'e.g. ATM withdrawal, Monthly savings allocation, Wallet cash-in'
                                            : data.type === 'credit'
                                            ? 'Source of earnings (e.g. Monthly salary, Freelance milestone, Dividend)'
                                            : 'What was this expense for? (e.g. Team dinner, Office supplies, Rent)'
                                    }
                                />
                                <InputError message={errors.description} className="mt-1.5" />
                            </div>

                            <div className="md:col-span-2">
                                <button
                                    type="button"
                                    onClick={() => setShowMoreOptions((prev) => !prev)}
                                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
                                >
                                    <span>More options (Date, Payee, Tags, Receipt)</span>
                                    <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform duration-200 ${showMoreOptions ? 'rotate-180' : ''}`} />
                                </button>
                            </div>

                            <MotionAccordion open={showMoreOptions} className="md:col-span-2">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                            {/* Tags (comma-separated) */}
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="tags" value="Tags (comma-separated)" />
                                <TextInput
                                    id="tags"
                                    type="text"
                                    className="w-full mt-1 font-mono"
                                    value={data.tags}
                                    onChange={(e) => setData('tags', e.target.value)}
                                    placeholder="e.g. eid, family, office"
                                />
                                {allTags.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 mt-2">
                                        {allTags.map((t) => {
                                            const current = parseTagInput(data.tags);
                                            const isActive = current.includes(t);
                                            return (
                                                <button
                                                    key={t}
                                                    type="button"
                                                    onClick={() => {
                                                        if (isActive) {
                                                            setData('tags', current.filter((x) => x !== t).join(', '));
                                                        } else {
                                                            setData('tags', [...current, t].join(', '));
                                                        }
                                                    }}
                                                    className={`text-[10px] font-mono font-bold px-2 py-0.5 border transition-colors cursor-pointer ${
                                                        isActive
                                                            ? 'border-slate-900 bg-slate-900 text-white'
                                                            : 'border-slate-300 text-slate-600 hover:border-slate-900 hover:text-slate-900'
                                                    }`}
                                                >
                                                    #{t}
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                                <InputError message={errors.tags} className="mt-1.5" />
                            </div>

                            {/* Details Row: Payee / Ref & Date */}
                            {data.type === 'transfer' ? (
                                <>
                                    <div>
                                        <InputLabel htmlFor="reference" value="Transfer TrxID / Ref # (Optional)" />
                                        <TextInput
                                            id="reference"
                                            type="text"
                                            className="w-full mt-1"
                                            value={data.reference}
                                            onChange={(e) => setData('reference', e.target.value)}
                                            placeholder="e.g. Bank TrxID, Deposit Slip #"
                                        />
                                        <InputError message={errors.reference} className="mt-1.5" />
                                    </div>

                                    <div>
                                        <InputLabel value="Transfer Date" />
                                        <DatePicker
                                            value={data.transaction_date}
                                            onChange={(val) => setData('transaction_date', val)}
                                            placeholder="Select Transfer Date"
                                            className="w-full mt-1"
                                            align="auto"
                                        />
                                        <InputError message={errors.transaction_date} className="mt-1.5" />
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div>
                                        <InputLabel
                                            htmlFor="payee"
                                            value={data.type === 'credit' ? 'Payer / Source Entity' : 'Payee / Merchant'}
                                        />
                                        <TextInput
                                            id="payee"
                                            type="text"
                                            className="w-full mt-1"
                                            value={data.payee}
                                            onChange={(e) => setData('payee', e.target.value)}
                                            placeholder={
                                                data.type === 'credit'
                                                    ? 'Entity or client paying (e.g. Acme Corp, Upwork, Client X)'
                                                    : 'Merchant or person paid (e.g. Aarong, Netflix, Landlord)'
                                            }
                                        />
                                        <InputError message={errors.payee} className="mt-1.5" />
                                    </div>

                                    <div>
                                        <InputLabel value="Transaction Date" />
                                        <DatePicker
                                            value={data.transaction_date}
                                            onChange={(val) => setData('transaction_date', val)}
                                            placeholder="Select Transaction Date"
                                            className="w-full mt-1"
                                            align="auto"
                                        />
                                        <InputError message={errors.transaction_date} className="mt-1.5" />
                                    </div>
                                </>
                            )}

                            {/* Receipt File Upload */}
                            {receiptUploadsEnabled ? (
                                <div className="md:col-span-2">
                                    <div className="flex items-center justify-between mb-1">
                                        <InputLabel htmlFor="receipt" value="Receipt or Invoice (Optional - JPG, PNG, WebP, PDF max 10MB)" />
                                        <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 uppercase tracking-wider">
                                            Pro
                                        </span>
                                    </div>
                                    <div className="mt-1 flex flex-col sm:flex-row sm:items-center gap-3">
                                        <input
                                            id="receipt"
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp,application/pdf"
                                            onChange={(e) => setData('receipt', e.target.files ? e.target.files[0] : null)}
                                            className="w-full border border-slate-300 bg-background p-2 font-mono text-xs font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                        />
                                        {editingTransaction?.metadata?.receipt_url && !data.receipt && (
                                            <div className="shrink-0 flex items-center gap-2">
                                                <a
                                                    href={editingTransaction.metadata.receipt_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs font-mono font-bold text-sky-700 hover:text-sky-900 border border-sky-300 bg-sky-50 px-2 py-1.5 inline-flex items-center gap-1"
                                                >
                                                    <Paperclip className="h-3 w-3" />
                                                    <span>View Current</span>
                                                </a>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setConfirmAction({
                                                            title: 'Remove Receipt',
                                                            message: 'Remove the attached receipt from this transaction?',
                                                            confirmLabel: 'Remove',
                                                            tone: 'danger',
                                                            onConfirm: () => {
                                                                router.delete(route('transactions.receipt.destroy', editingTransaction.id), {
                                                                    preserveScroll: true,
                                                                    onSuccess: () => {
                                                                        setEditingTransaction((prev) => prev ? {
                                                                            ...prev,
                                                                            metadata: { ...prev.metadata, receipt_url: undefined, receipt_path: undefined }
                                                                        } : null);
                                                                    }
                                                                });
                                                            },
                                                        });
                                                    }}
                                                    className="text-xs font-mono font-bold text-rose-700 hover:text-rose-900 border border-rose-300 bg-rose-50 px-2 py-1.5 inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                    <span>Remove</span>
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    <InputError message={errors.receipt} className="mt-1.5" />
                                </div>
                            ) : (
                                <div className="md:col-span-2">
                                    <div className="flex items-center justify-between mb-1.5">
                                        <InputLabel value="Receipt or Invoice" />
                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-mono font-bold bg-amber-100 text-amber-900 border border-amber-300 uppercase tracking-wider">
                                            <Lock className="h-2.5 w-2.5" />
                                            <span>Pro Feature</span>
                                        </span>
                                    </div>

                                    {editingTransaction?.metadata?.receipt_url && (
                                        <div className="mb-2 p-2.5 bg-sky-50 border border-sky-200 flex items-center justify-between">
                                            <span className="text-xs font-mono text-sky-900">Current attached receipt:</span>
                                            <div className="flex items-center gap-2">
                                                <a
                                                    href={editingTransaction.metadata.receipt_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs font-mono font-bold text-sky-700 hover:text-sky-900 border border-sky-300 bg-white px-2 py-1 inline-flex items-center gap-1"
                                                >
                                                    <Paperclip className="h-3 w-3" />
                                                    <span>View Current</span>
                                                </a>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setConfirmAction({
                                                            title: 'Remove Receipt',
                                                            message: 'Remove the attached receipt from this transaction?',
                                                            confirmLabel: 'Remove',
                                                            tone: 'danger',
                                                            onConfirm: () => {
                                                                router.delete(route('transactions.receipt.destroy', editingTransaction.id), {
                                                                    preserveScroll: true,
                                                                    onSuccess: () => {
                                                                        setEditingTransaction((prev) => prev ? {
                                                                            ...prev,
                                                                            metadata: { ...prev.metadata, receipt_url: undefined, receipt_path: undefined }
                                                                        } : null);
                                                                    }
                                                                });
                                                            },
                                                        });
                                                    }}
                                                    className="text-xs font-mono font-bold text-rose-700 hover:text-rose-900 border border-rose-300 bg-white px-2 py-1 inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                    <span>Remove</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                    <div className="border border-slate-300 bg-slate-50 p-4 text-center space-y-2">
                                        <div className="flex items-center justify-center gap-2">
                                            <Lock className="h-4 w-4 text-amber-600" />
                                            <span className="font-serif text-sm font-bold text-slate-900">Receipt Attachment is a Pro Feature</span>
                                        </div>
                                        <p className="text-xs font-mono text-slate-500 max-w-md mx-auto">
                                            Attach receipts, invoices, and documents (up to 10MB JPG, PNG, WebP, PDF) to keep your records audit-ready.
                                        </p>
                                        <div className="pt-1">
                                            <a
                                                href="/settings/billing"
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
                                            >
                                                <Lock className="h-3 w-3" />
                                                <span>Upgrade Plan</span>
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            )}

                                </div>
                            </MotionAccordion>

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
                                {editingTransaction
                                    ? 'Save Changes'
                                    : data.type === 'transfer'
                                    ? 'Execute Transfer'
                                    : data.type === 'credit'
                                    ? 'Record Income'
                                    : 'Record Expense'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Manage & Add Custom Category Modal */}
                <CategoryModal
                    isOpen={isCategoryModalOpen}
                    onClose={() => setIsCategoryModalOpen(false)}
                    customCategories={customCategories}
                    defaultType={data.type === 'credit' ? 'income' : 'expense'}
                    onCategoryCreated={(categoryName, categoryObj) => {
                        if (categoryObj) {
                            setData('category_id', categoryObj.id);
                        } else {
                            const found = categories.find(
                                (c) => c.name.toLowerCase() === categoryName.trim().toLowerCase()
                            );
                            if (found) setData('category_id', found.id);
                        }
                    }}
                />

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
                                    className="form-select"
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

                {/* View Receipt Modal */}
                {viewingReceipt && (
                    <Modal show={!!viewingReceipt} onClose={() => setViewingReceipt(null)} maxWidth="2xl">
                        <div className="p-6 space-y-4 bg-white font-sans">
                            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                                <div>
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">DOCUMENT PROOF</span>
                                    <h3 className="font-serif text-xl font-bold text-slate-900">{viewingReceipt.description}</h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setViewingReceipt(null)}
                                    className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                                    aria-label="Close receipt modal"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="flex justify-center items-center bg-slate-50 border border-slate-200 p-4 min-h-[300px] max-h-[70vh] overflow-auto">
                                {viewingReceipt.mime?.includes('pdf') ? (
                                    <div className="text-center space-y-3 py-6">
                                        <FileText className="h-16 w-16 text-slate-400 mx-auto" />
                                        <p className="font-mono text-xs text-slate-600 font-bold">PDF Document Attached</p>
                                        <a
                                            href={viewingReceipt.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1.5 px-4 py-2 border border-slate-900 bg-slate-900 text-white font-mono text-xs font-bold hover:bg-slate-800 transition-colors"
                                        >
                                            <ExternalLink className="h-4 w-4" />
                                            <span>Open PDF in New Tab</span>
                                        </a>
                                    </div>
                                ) : (
                                    <img
                                        src={viewingReceipt.url}
                                        alt="Receipt Document"
                                        className="max-h-[60vh] max-w-full object-contain border border-slate-200 shadow-sm"
                                    />
                                )}
                            </div>

                            <div className="pt-3 border-t border-slate-200 flex items-center justify-between font-mono text-xs">
                                <a
                                    href={viewingReceipt.url}
                                    download
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-slate-700 hover:text-slate-900 underline inline-flex items-center gap-1"
                                >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>Download Original</span>
                                </a>
                                <SecondaryButton type="button" onClick={() => setViewingReceipt(null)}>
                                    Close
                                </SecondaryButton>
                            </div>
                        </div>
                    </Modal>
                )}

                {/* Transaction Detail Slide-Over Drawer */}
                <MotionDrawer
                    isOpen={!!selectedTransaction}
                    onClose={() => setSelectedTransaction(null)}
                    ariaLabel="Transaction Details"
                >
                    {selectedTransaction && (
                        <>
                            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                                <div>
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                                        Transaction Details
                                    </span>
                                    <h3 className="font-serif text-xl font-bold text-slate-900 mt-0.5">
                                        {selectedTransaction.description || selectedTransaction.payee || 'Transaction'}
                                    </h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedTransaction(null)}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                                    aria-label="Close details"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                                            <div className="p-6 space-y-6 overflow-y-auto flex-1">
                                                <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 text-center space-y-1">
                                                    <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">
                                                        {selectedTransaction.type === 'credit' ? 'Income' : selectedTransaction.type === 'transfer' ? 'Transfer' : 'Expense'}
                                                    </span>
                                                    <p className={`text-3xl font-bold tabular-nums ${
                                                        selectedTransaction.type === 'credit' ? 'text-emerald-700' : 'text-slate-900'
                                                    }`}>
                                                        {selectedTransaction.type === 'credit' ? '+' : selectedTransaction.type === 'transfer' ? '' : '-'}
                                                        {format(selectedTransaction.amount, selectedTransaction.account?.currency)}
                                                    </p>
                                                    <p className="text-xs text-slate-500">
                                                        {formatDisplayDate(selectedTransaction.transaction_date)}
                                                    </p>
                                                </div>

                                                <div className="space-y-3 text-sm">
                                                    <div className="flex justify-between py-2 border-b border-slate-100">
                                                        <span className="text-slate-500">Account</span>
                                                        <span className="font-semibold text-slate-900">{selectedTransaction.account?.name}</span>
                                                    </div>
                                                    {selectedTransaction.to_account && (
                                                        <div className="flex justify-between py-2 border-b border-slate-100">
                                                            <span className="text-slate-500">To Account</span>
                                                            <span className="font-semibold text-slate-900">{selectedTransaction.to_account.name}</span>
                                                        </div>
                                                    )}
                                                    {selectedTransaction.category && (
                                                        <div className="flex justify-between py-2 border-b border-slate-100">
                                                            <span className="text-slate-500">Category</span>
                                                            <span className="font-semibold text-slate-900">{selectedTransaction.category.name}</span>
                                                        </div>
                                                    )}
                                                    {selectedTransaction.payee && (
                                                        <div className="flex justify-between py-2 border-b border-slate-100">
                                                            <span className="text-slate-500">Payee</span>
                                                            <span className="font-semibold text-slate-900">{selectedTransaction.payee}</span>
                                                        </div>
                                                    )}
                                                    {selectedTransaction.reference && (
                                                        <div className="flex justify-between py-2 border-b border-slate-100">
                                                            <span className="text-slate-500">Reference</span>
                                                            <span className="font-medium text-slate-700">{selectedTransaction.reference}</span>
                                                        </div>
                                                    )}
                                                    {selectedTransaction.notes && (
                                                        <div className="pt-2 space-y-1">
                                                            <span className="text-xs font-medium text-slate-500 block">Notes</span>
                                                            <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-200">
                                                                {selectedTransaction.notes}
                                                            </p>
                                                        </div>
                                                    )}
                                                    {selectedTransaction.tags && selectedTransaction.tags.length > 0 && (
                                                        <div className="pt-2 space-y-1.5">
                                                            <span className="text-xs font-medium text-slate-500 block">Tags</span>
                                                            <div className="flex flex-wrap gap-1.5">
                                                                {selectedTransaction.tags.map((t) => (
                                                                    <span key={t} className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                                                                        #{t}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                    {selectedTransaction.metadata?.receipt_url && (
                                                        <div className="pt-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => setViewingReceipt({
                                                                    url: selectedTransaction.metadata!.receipt_url!,
                                                                    mime: selectedTransaction.metadata?.receipt_mime,
                                                                    description: selectedTransaction.description || 'Receipt',
                                                                })}
                                                                className="w-full py-2.5 px-4 rounded-lg border border-sky-200 bg-sky-50 text-sky-800 text-xs font-semibold hover:bg-sky-100 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                                            >
                                                                <Paperclip className="h-4 w-4" />
                                                                <span>View Attached Receipt</span>
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            <div className="p-6 border-t border-slate-200 flex items-center justify-between gap-3 bg-slate-50/50">
                                                <DangerButton
                                                    type="button"
                                                    onClick={() => deleteTransaction(selectedTransaction.id)}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                                                    <span>Delete</span>
                                                </DangerButton>
                                    <PrimaryButton
                                        type="button"
                                        onClick={() => {
                                            const tx = selectedTransaction;
                                            setSelectedTransaction(null);
                                            openEditModal(tx);
                                        }}
                                    >
                                        <Edit2 className="h-3.5 w-3.5 mr-1.5" />
                                        <span>Edit Transaction</span>
                                    </PrimaryButton>
                                </div>
                            </>
                        )}
                    </MotionDrawer>

                <ConfirmDialog
                    isOpen={!!confirmAction}
                    onClose={() => setConfirmAction(null)}
                    onConfirm={() => confirmAction?.onConfirm()}
                    title={confirmAction?.title ?? ''}
                    message={confirmAction?.message ?? ''}
                    confirmLabel={confirmAction?.confirmLabel}
                    tone={confirmAction?.tone}
                />
            </div>
        </AppLayout>
    );
}
