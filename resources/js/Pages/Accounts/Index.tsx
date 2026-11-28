import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Plus,
    Wallet,
    Banknote,
    CreditCard,
    Smartphone,
    ArrowUpRight,
    Edit2,
    Trash2,
    RotateCcw,
    Search,
    X
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import Checkbox from '@/Components/Checkbox';
import DataView, { Column } from '@/Components/DataView';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import ConfirmDialog from '@/Components/ConfirmDialog';
import AccountCardGrid from '@/Components/Accounts/AccountCardGrid';
import { MotionSegmentedControl } from '@/Components/Motion/MotionSegmentedControl';
import { useCurrency } from '@/hooks/useCurrency';

interface AccountItem {
    id: string;
    name: string;
    type: 'bank' | 'wallet' | 'cash' | 'credit_card' | string;
    provider: string | null;
    account_number: string | null;
    balance: number;
    initial_balance: number;
    currency: string;
    is_active: boolean;
    include_in_net_worth: boolean;
    notes: string | null;
    deleted_at?: string | null;
}

interface SummaryItem {
    type: string;
    count: number;
    total_balance: number;
}

interface Props {
    accounts: AccountItem[];
    trashedAccounts?: AccountItem[];
    summary: SummaryItem[];
    netWorth: number;
}

export default function Index({ accounts = [], trashedAccounts = [], summary = [], netWorth = 0 }: Props) {
    const { currency, symbol, format } = useCurrency();
    const { url, subscription } = usePage().props as any;
    const maxAccounts = subscription?.entitlements?.max_accounts ?? -1;
    const isLimitReached = maxAccounts !== -1 && accounts.length >= maxAccounts;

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
    const [selectedType, setSelectedType] = useState<string>('all');
    const [layoutView, setLayoutView] = useState<'cards' | 'table'>('cards');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState<AccountItem | null>(null);
    const [confirmAction, setConfirmAction] = useState<{
        title: string;
        message: string;
        confirmLabel: string;
        tone: 'danger' | 'primary';
        onConfirm: () => void;
    } | null>(null);

    useEffect(() => {
        if (selectedType === 'trashed' && trashedAccounts.length === 0) {
            setSelectedType('all');
        }
    }, [selectedType, trashedAccounts]);

    const getAccountBadge = (type: string) => {
        switch (type) {
            case 'bank':
                return { label: 'BANK ACCOUNT', icon: <Wallet className="h-4 w-4 text-slate-900" /> };
            case 'wallet':
                return { label: 'DIGITAL WALLET', icon: <Smartphone className="h-4 w-4 text-slate-900" /> };
            case 'credit_card':
                return { label: 'CREDIT CARD', icon: <CreditCard className="h-4 w-4 text-slate-900" /> };
            case 'cash':
                return { label: 'CASH RESERVE', icon: <Banknote className="h-4 w-4 text-slate-900" /> };
            default:
                return { label: type.toUpperCase(), icon: <Wallet className="h-4 w-4 text-slate-900" /> };
        }
    };

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors, transform } = useForm({
        name: '',
        type: 'bank',
        provider: '',
        account_number: '',
        initial_balance: '',
        currency: currency || 'BDT',
        is_active: true as boolean,
        include_in_net_worth: true,
        notes: '',
    });

    const openAddModal = () => {
        reset();
        clearErrors();
        setEditingAccount(null);
        setIsModalOpen(true);
    };

    const openEditModal = (acc: AccountItem) => {
        setEditingAccount(acc);
        setData({
            name: acc.name,
            type: acc.type,
            provider: acc.provider || '',
            account_number: acc.account_number || '',
            initial_balance: (acc.initial_balance ?? acc.balance).toString(),
            currency: acc.currency || currency || 'BDT',
            is_active: acc.is_active ?? true,
            include_in_net_worth: acc.include_in_net_worth,
            notes: acc.notes || '',
        });
        clearErrors();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingAccount(null);
        reset();
    };

    const handleSubmitAccount = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingAccount) {
            // initial_balance is create-only: never send on update (server strips it too)
            transform((formData) => {
                const { initial_balance: _ib, ...editPayload } = formData as any;
                return editPayload;
            });
            put(route('accounts.update', editingAccount.id), {
                onSuccess: () => closeModal(),
            });
        } else {
            transform((formData) => formData);
            post(route('accounts.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const handleDeleteAccount = (acc: AccountItem) => {
        setConfirmAction({
            title: 'Delete Account',
            message: `Are you sure you want to delete "${acc.name}"? This action will remove the account from your list.`,
            confirmLabel: 'Delete Account',
            tone: 'danger',
            onConfirm: () => destroy(route('accounts.destroy', acc.id)),
        });
    };

    const handleRestoreAccount = (acc: AccountItem) => {
        setConfirmAction({
            title: 'Restore Account',
            message: `Are you sure you want to restore "${acc.name}"?`,
            confirmLabel: 'Restore',
            tone: 'primary',
            onConfirm: () => router.post(route('accounts.restore', acc.id)),
        });
    };

    const filteredAccounts = useMemo(() => {
        const sourceList = selectedType === 'trashed' ? trashedAccounts : accounts;
        return sourceList.filter((acc) => {
            const matchesSearch =
                acc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (acc.provider && acc.provider.toLowerCase().includes(searchQuery.toLowerCase()));

            const matchesType = selectedType === 'all' || selectedType === 'trashed' || acc.type === selectedType;

            return matchesSearch && matchesType;
        });
    }, [accounts, trashedAccounts, searchQuery, selectedType]);

    const totalLiquidAssets = useMemo(() => {
        return accounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
    }, [accounts]);

    const bankSummary = useMemo(() => summary.find((s) => s.type === 'bank'), [summary]);
    const walletSummary = useMemo(() => summary.find((s) => s.type === 'wallet'), [summary]);
    const otherSummary = useMemo(() => {
        const others = summary.filter((s) => s.type !== 'bank' && s.type !== 'wallet');
        return {
            count: others.reduce((sum, s) => sum + s.count, 0),
            total_balance: others.reduce((sum, s) => sum + Number(s.total_balance), 0),
        };
    }, [summary]);

    const typeCounts = useMemo(() => {
        const counts: Record<string, number> = {
            all: accounts.length,
            bank: 0,
            wallet: 0,
            credit_card: 0,
            cash: 0,
        };
        accounts.forEach((acc) => {
            if (counts[acc.type] !== undefined) {
                counts[acc.type]++;
            } else {
                counts[acc.type] = (counts[acc.type] || 0) + 1;
            }
        });
        return counts;
    }, [accounts]);

    const typeTabs = useMemo(() => {
        const standardTabs = [
            { key: 'all', label: `All (${typeCounts.all})` },
            { key: 'bank', label: `Bank Accounts (${typeCounts.bank || 0})` },
            { key: 'wallet', label: `Digital Wallets (${typeCounts.wallet || 0})` },
            { key: 'credit_card', label: `Credit Cards (${typeCounts.credit_card || 0})` },
            { key: 'cash', label: `Cash Reserves (${typeCounts.cash || 0})` },
        ];
        Object.keys(typeCounts).forEach((k) => {
            if (!['all', 'bank', 'wallet', 'credit_card', 'cash'].includes(k) && typeCounts[k] > 0) {
                standardTabs.push({
                    key: k,
                    label: `${k.replace('_', ' ')} (${typeCounts[k]})`,
                });
            }
        });
        if (trashedAccounts.length > 0) {
            standardTabs.push({
                key: 'trashed',
                label: `Archived (${trashedAccounts.length})`,
            });
        }
        return standardTabs;
    }, [typeCounts, trashedAccounts]);

    // DataView List Mode Columns
    const columns: Column<AccountItem>[] = [
        {
            key: 'account',
            header: 'Account Name',
            render: (acc) => {
                const styleInfo = getAccountBadge(acc.type);
                return (
                    <div className="flex items-center gap-3">
                        <div className="h-8 w-8 border border-slate-300 bg-background flex items-center justify-center shrink-0">
                            {styleInfo.icon}
                        </div>
                        <div>
                            {selectedType === 'trashed' ? (
                                <span className="font-bold text-slate-500 line-through">
                                    {acc.name}
                                </span>
                            ) : (
                                <Link href={route('accounts.show', acc.id)} className="font-bold text-slate-900 hover:underline">
                                    {acc.name}
                                </Link>
                            )}
                            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mt-0.5">
                                {acc.provider || acc.type}
                            </span>
                        </div>
                    </div>
                );
            }
        },
        {
            key: 'type',
            header: 'Type',
            render: (acc) => (
                <span className="text-[10px] font-mono font-bold border border-slate-300 px-2 py-0.5 bg-background uppercase">
                    {acc.type.replace('_', ' ')}
                </span>
            )
        },
        {
            key: 'balance',
            header: 'Balance',
            align: 'right',
            render: (acc) => (
                <span className="text-xs font-mono font-bold tabular-nums text-slate-900">
                    {format(acc.balance, acc.currency)}
                </span>
            )
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (acc) => (
                <div className="flex items-center justify-end gap-1 font-mono text-xs">
                    {selectedType === 'trashed' ? (
                        <button
                            type="button"
                            onClick={() => handleRestoreAccount(acc)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-slate-900 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-300 hover:border-emerald-600 transition-colors cursor-pointer text-xs font-mono font-bold"
                            title="Restore Account"
                            aria-label={`Restore ${acc.name}`}
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            <span>Restore</span>
                        </button>
                    ) : (
                        <>
                            <Link
                                href={route('accounts.show', acc.id)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors"
                                title="View Account Details"
                                aria-label={`View details for ${acc.name}`}
                            >
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                            <button
                                type="button"
                                onClick={() => openEditModal(acc)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                title="Edit Account"
                                aria-label={`Edit ${acc.name}`}
                            >
                                <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDeleteAccount(acc)}
                                className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                title="Delete Account"
                                aria-label={`Delete ${acc.name}`}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </>
                    )}
                </div>
            )
        }
    ];

    // DataView Card Mode Renderer
    const renderAccountCard = (account: AccountItem) => {
        const styleInfo = getAccountBadge(account.type);
        const isTrashed = selectedType === 'trashed' || !!account.deleted_at;
        return (
            <div className={`rounded-xl border ${isTrashed ? 'border-slate-200 bg-slate-50 opacity-90' : 'border-slate-200 bg-white shadow-xs'} p-6 space-y-6 flex flex-col justify-between h-full`}>
                <div>
                    <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center">
                                {styleInfo.icon}
                            </div>
                            <div>
                                <h4 className={`font-serif font-bold text-base ${isTrashed ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                                    {account.name}
                                </h4>
                                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mt-0.5">
                                    {account.provider || account.type}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            {isTrashed ? (
                                <button
                                    type="button"
                                    onClick={() => handleRestoreAccount(account)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-900 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-300 hover:border-emerald-600 transition-colors cursor-pointer text-xs font-mono font-bold"
                                    title="Restore Account"
                                    aria-label={`Restore ${account.name}`}
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span>Restore</span>
                                </button>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(account)}
                                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                        title="Edit Account"
                                        aria-label={`Edit ${account.name}`}
                                    >
                                        <Edit2 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteAccount(account)}
                                        className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                        title="Delete Account"
                                        aria-label={`Delete ${account.name}`}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="my-6 space-y-1">
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">
                            {isTrashed ? 'Archived Balance' : 'Current Balance'}
                        </span>
                        <div className="text-3xl font-mono font-bold text-slate-900 tabular-nums">
                            {format(account.balance, account.currency)}
                        </div>
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-between font-mono text-xs">
                    <span className="border border-slate-300 px-2 py-0.5 text-[10px] font-bold uppercase bg-background">
                        {isTrashed ? 'DELETED' : styleInfo.label}
                    </span>
                    {!isTrashed && (
                        <Link
                            href={route('accounts.show', account.id)}
                            className="text-slate-900 font-bold hover:underline inline-flex items-center gap-1"
                        >
                            <span>Inspect</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    )}
                </div>
            </div>
        );
    };

    return (
        <AppLayout header="Accounts Portfolio">
            <Head title="Accounts Portfolio" />

            <div className="space-y-6 font-sans">
                {/* Header Title & Add Account CTA */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">ASSET ARCHITECTURE</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Accounts Portfolio</h2>
                    </div>
                    <PrimaryButton
                        onClick={openAddModal}
                        className="w-full sm:w-auto justify-center"
                    >
                        <Plus className="h-4 w-4 mr-1" />
                        <span>Add Account</span>
                    </PrimaryButton>
                </div>

                {isLimitReached && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 font-semibold uppercase tracking-wider text-[10px]">
                                Limit Reached
                            </span>
                            <span className="text-slate-800 font-medium">
                                You have used {accounts.length} of {maxAccounts} allowed accounts on your current {subscription?.plan_name || 'Free'} plan.
                            </span>
                        </div>
                        <span className="text-slate-600 text-[11px]">
                            Upgrade to Pro for unlimited liquid accounts.
                        </span>
                    </div>
                )}

                {/* Standard 4-KPI Summary Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Consolidated Position
                        </span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {format(netWorth || totalLiquidAssets)}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            Across {accounts.length} Active Accounts
                        </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Bank Accounts
                        </span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {format(bankSummary?.total_balance || 0)}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            {bankSummary?.count || 0} Institutional Accounts
                        </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Digital Wallets
                        </span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {format(walletSummary?.total_balance || 0)}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            {walletSummary?.count || 0} Connected Wallets
                        </span>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">
                            Credit & Reserves
                        </span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {format(otherSummary.total_balance)}
                        </p>
                        <span className="text-[11px] text-slate-500 block truncate">
                            {otherSummary.count} Cards & Cash Reserves
                        </span>
                    </div>
                </div>

                {/* Detached Status / Type Filter Tabs Bar */}
                <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <MotionSegmentedControl
                        layoutId="accounts-type-pill"
                        value={selectedType}
                        onChange={setSelectedType}
                        options={typeTabs}
                    />
                    <MotionSegmentedControl
                        layoutId="accounts-layout-pill"
                        size="sm"
                        value={layoutView}
                        onChange={setLayoutView}
                        options={[
                            { key: 'cards', label: 'Cards' },
                            { key: 'table', label: 'Table' },
                        ]}
                    />
                </div>

                {layoutView === 'cards' ? (
                    <div className="space-y-4">
                        <div className="flex items-center gap-2">
                            <div className="relative flex-1 max-w-sm">
                                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search account name, provider..."
                                    aria-label="Search accounts"
                                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchQuery('');
                                            if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('search')) {
                                                router.get(route('accounts.index'), {}, { preserveState: true, replace: true });
                                            }
                                        }}
                                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
                                        aria-label="Clear search"
                                        title="Clear search"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>
                        <AccountCardGrid
                            accounts={filteredAccounts}
                            isTrashed={selectedType === 'trashed'}
                            onEdit={openEditModal}
                            onDelete={handleDeleteAccount}
                            onRestore={handleRestoreAccount}
                        />
                    </div>
                ) : (
                    <DataView<AccountItem>
                        data={filteredAccounts}
                        columns={columns}
                        cardRenderer={renderAccountCard}
                        keyExtractor={(acc) => acc.id}
                        subtitle="Linked Accounts"
                        title="Account Records"
                        searchable={true}
                        searchValue={searchQuery}
                        onSearchChange={setSearchQuery}
                        searchPlaceholder="Search account name, provider..."
                        emptyMessage="No records found matching your criteria."
                        defaultView="list"
                    />
                )}

                {/* Add/Edit Account Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="xl">
                    <form onSubmit={handleSubmitAccount} className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">ACCOUNT REGISTRATION</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">
                                    {editingAccount ? 'Edit Account Details' : 'Add New Account'}
                                </h3>
                            </div>
                            <button type="button" onClick={closeModal} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {!editingAccount && isLimitReached && (
                            <div className="p-3 bg-rose-50 border border-rose-300 text-rose-900 text-xs font-mono font-bold">
                                ⚠ Plan Limit Reached: Your {subscription?.plan_name || 'Free'} plan allows up to {maxAccounts} accounts ({accounts.length}/{maxAccounts} used). Please upgrade to Pro to add more accounts.
                            </div>
                        )}

                        <div className="space-y-4 font-mono text-xs">
                            <div>
                                <InputLabel htmlFor="name" value="Account Label Name" />
                                <TextInput
                                    id="name"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Dutch Bangla Bank, Bkash Wallet"
                                    required
                                />
                                <InputError message={errors.name} className="mt-1.5" />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <InputLabel htmlFor="type" value="Account Classification" />
                                    <select
                                        id="type"
                                        className="form-select"
                                        value={data.type}
                                        onChange={(e) => setData('type', e.target.value)}
                                    >
                                        <option value="bank">Bank Account</option>
                                        <option value="wallet">Digital Wallet (MFS)</option>
                                        <option value="cash">Physical Cash</option>
                                        <option value="credit_card">Credit Card</option>
                                        <option value="investment">Investment Account</option>
                                        <option value="other">Other</option>
                                    </select>
                                    <InputError message={errors.type} className="mt-1.5" />
                                </div>

                                <div>
                                    <InputLabel htmlFor="provider" value="Financial Provider" />
                                    <TextInput
                                        id="provider"
                                        type="text"
                                        className="w-full mt-1"
                                        value={data.provider}
                                        onChange={(e) => setData('provider', e.target.value)}
                                        placeholder="e.g. DBBL, bKash, City Bank"
                                    />
                                    <InputError message={errors.provider} className="mt-1.5" />
                                </div>
                            </div>

                            <div>
                                <InputLabel htmlFor="initial_balance" value={editingAccount ? `Current Balance (read-only, ${currency})` : `Initial Balance (${currency})`} />
                                <div className={`flex items-center border border-slate-300 ${editingAccount ? 'bg-slate-100 opacity-80 cursor-not-allowed' : 'bg-background'} px-4 py-2 mt-1`}>
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                    <input
                                        id="initial_balance"
                                        type="number"
                                        step="0.01"
                                        disabled={!!editingAccount}
                                        className={`w-full bg-transparent text-xl font-mono font-bold tabular-nums text-slate-900 border-none outline-none p-0 focus:ring-0 ${editingAccount ? 'cursor-not-allowed text-slate-500' : ''}`}
                                        value={editingAccount ? String(editingAccount.balance ?? '') : data.initial_balance}
                                        onChange={(e) => setData('initial_balance', e.target.value)}
                                        placeholder="0.00"
                                        required={!editingAccount}
                                    />
                                </div>
                                {editingAccount ? (
                                    <p className="mt-1 text-[11px] text-slate-500 font-sans">
                                        Account balance is managed via transactions. Record an adjustment or transfer to change balance.
                                    </p>
                                ) : (
                                    <InputError message={errors.initial_balance} className="mt-1.5" />
                                )}
                            </div>

                            <div>
                                <InputLabel htmlFor="account_number" value="Account Number" />
                                <TextInput
                                    id="account_number"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.account_number}
                                    onChange={(e) => setData('account_number', e.target.value)}
                                    placeholder="Last 4 digits or reference ID"
                                />
                                <InputError message={errors.account_number} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel htmlFor="notes" value="Notes (Optional)" />
                                <TextInput
                                    id="notes"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    placeholder="Memo or reference"
                                />
                                <InputError message={errors.notes} className="mt-1.5" />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                                <label className="flex items-center gap-2.5 cursor-pointer">
                                    <Checkbox
                                        name="is_active"
                                        checked={data.is_active}
                                        onChange={(e) => setData('is_active', e.target.checked)}
                                    />
                                    <span className="text-xs font-semibold text-slate-700">Account is Active</span>
                                </label>
                                <label className="flex items-center gap-2.5 cursor-pointer">
                                    <Checkbox
                                        name="include_in_net_worth"
                                        checked={data.include_in_net_worth}
                                        onChange={(e) => setData('include_in_net_worth', e.target.checked)}
                                    />
                                    <span className="text-xs font-semibold text-slate-700">Include this balance in Total Net Worth calculations</span>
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
                                {editingAccount ? 'Save Changes' : 'Create Account'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>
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
