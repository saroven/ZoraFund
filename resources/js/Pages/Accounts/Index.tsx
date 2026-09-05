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
import { formatCurrency } from '@/lib/formatters';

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
}

interface SummaryItem {
    type: string;
    count: number;
    total_balance: number;
}

interface Props {
    accounts: AccountItem[];
    summary: SummaryItem[];
    netWorth: number;
}

export default function Index({ accounts = [], summary = [], netWorth = 0 }: Props) {
    const { url } = usePage();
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
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState<AccountItem | null>(null);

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

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        name: '',
        type: 'bank',
        provider: '',
        account_number: '',
        initial_balance: '',
        currency: 'BDT',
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
            currency: acc.currency || 'BDT',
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
            const { initial_balance: _ib, ...editPayload } = data as any;
            router.put(route('accounts.update', editingAccount.id), editPayload, {
                onSuccess: () => closeModal(),
            });
        } else {
            post(route('accounts.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const handleDeleteAccount = (acc: AccountItem) => {
        if (confirm(`Are you sure you want to delete "${acc.name}"? This action will remove the account from your portfolio.`)) {
            destroy(route('accounts.destroy', acc.id));
        }
    };

    const filteredAccounts = useMemo(() => {
        return accounts.filter((acc) => {
            const matchesSearch =
                acc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (acc.provider && acc.provider.toLowerCase().includes(searchQuery.toLowerCase()));

            const matchesType = selectedType === 'all' || acc.type === selectedType;

            return matchesSearch && matchesType;
        });
    }, [accounts, searchQuery, selectedType]);

    const totalLiquidAssets = useMemo(() => {
        return accounts.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
    }, [accounts]);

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
                            <Link href={route('accounts.show', acc.id)} className="font-bold text-slate-900 hover:underline">
                                {acc.name}
                            </Link>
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
                    {formatCurrency(acc.balance)}
                </span>
            )
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (acc) => (
                <div className="flex items-center justify-end gap-1 font-mono text-xs">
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
                </div>
            )
        }
    ];

    // DataView Card Mode Renderer
    const renderAccountCard = (account: AccountItem) => {
        const styleInfo = getAccountBadge(account.type);
        return (
            <div className="border-2 border-slate-900 bg-white p-6 space-y-6 flex flex-col justify-between h-full">
                <div>
                    <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 border border-slate-300 bg-background flex items-center justify-center">
                                {styleInfo.icon}
                            </div>
                            <div>
                                <h4 className="font-serif font-bold text-slate-900 text-base">
                                    {account.name}
                                </h4>
                                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mt-0.5">
                                    {account.provider || account.type}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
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
                        </div>
                    </div>

                    <div className="my-6 space-y-1">
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Current Balance</span>
                        <div className="text-3xl font-mono font-bold text-slate-900 tabular-nums">
                            {formatCurrency(account.balance)}
                        </div>
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-between font-mono text-xs">
                    <span className="border border-slate-300 px-2 py-0.5 text-[10px] font-bold uppercase bg-background">
                        {styleInfo.label}
                    </span>
                    <Link
                        href={route('accounts.show', account.id)}
                        className="text-slate-900 font-bold hover:underline inline-flex items-center gap-1"
                    >
                        <span>Inspect</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                </div>
            </div>
        );
    };

    return (
        <AppLayout header="Accounts Portfolio">
            <Head title="Accounts Portfolio" />

            <div className="space-y-8">
                {/* Header Title & Add Account CTA */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">ASSET ARCHITECTURE</span>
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

                {/* Consolidated Balance Sheet Hero Banner */}
                <div className="border-2 border-slate-900 bg-white p-4 sm:p-8 space-y-4 sm:space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-8 items-center">
                        <div className="md:col-span-6 space-y-1.5 sm:space-y-2">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                CONSOLIDATED LIQUID POSITION
                            </span>
                            <div className="text-2xl sm:text-4xl font-mono font-bold text-slate-900 tabular-nums">
                                {formatCurrency(netWorth || totalLiquidAssets)}
                            </div>
                            <p className="text-xs font-sans text-slate-600">
                                Total consolidated funds across <strong className="text-slate-900">{accounts.length} linked accounts</strong>.
                            </p>
                        </div>

                        <div className="md:col-span-6 grid grid-cols-2 gap-2 sm:gap-3 border-t md:border-t-0 md:border-l-2 border-slate-200 pt-3 md:pt-0 md:pl-8 text-xs font-mono">
                            {summary.map((item) => (
                                <div key={item.type} className="p-2 sm:p-3 border border-slate-200 bg-background">
                                    <span className="text-[10px] sm:text-xs text-slate-500 uppercase block">{item.type}s</span>
                                    <span className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums block mt-0.5">{formatCurrency(item.total_balance)}</span>
                                    <span className="text-[10px] sm:text-xs text-slate-500">{item.count} Active</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* DataView Reusable Table & Grid Component */}
                <DataView<AccountItem>
                    data={filteredAccounts}
                    columns={columns}
                    cardRenderer={renderAccountCard}
                    keyExtractor={(acc) => acc.id}
                    subtitle="LINKED ASSET PORTFOLIO"
                    title="Account Records"
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search account name, provider..."
                    emptyMessage="No records found matching your criteria."
                    defaultView="card"
                    headerActions={
                        <div className="flex items-center border border-slate-900 text-xs font-mono w-full sm:w-auto overflow-x-auto">
                            {['all', 'bank', 'wallet', 'credit_card', 'cash'].map((type) => (
                                <button
                                    key={type}
                                    type="button"
                                    onClick={() => setSelectedType(type)}
                                    aria-pressed={selectedType === type}
                                    className={`px-3 py-2 uppercase font-bold transition-colors shrink-0 cursor-pointer ${
                                        selectedType === type
                                            ? 'bg-slate-900 text-white'
                                            : 'bg-white text-slate-700 hover:bg-slate-50'
                                    }`}
                                >
                                    {type === 'all' ? `All (${accounts.length})` : type.replace('_', ' ')}
                                </button>
                            ))}
                        </div>
                    }
                />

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
                                        className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 font-mono text-xs font-semibold text-slate-900 focus:border-slate-900 outline-none"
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
                                <InputLabel htmlFor="initial_balance" value={editingAccount ? "Current Balance (read-only, BDT)" : "Initial Balance (BDT)"} />
                                <div className={`flex items-center border border-slate-300 ${editingAccount ? 'bg-slate-100 opacity-80 cursor-not-allowed' : 'bg-background'} px-4 py-2 mt-1`}>
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">৳</span>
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
            </div>
        </AppLayout>
    );
}
