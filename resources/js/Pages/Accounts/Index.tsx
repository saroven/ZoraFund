import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import {
    Plus,
    Wallet,
    Banknote,
    CreditCard,
    Smartphone,
    Search,
    ArrowUpRight,
    Edit2,
    Trash2,
    X
} from 'lucide-react';
import { useState, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import Checkbox from '@/Components/Checkbox';

interface AccountItem {
    id: string;
    name: string;
    type: 'bank' | 'wallet' | 'cash' | 'credit_card' | string;
    provider: string | null;
    account_number: string | null;
    balance: number;
    currency: string;
    color: string | null;
    icon: string | null;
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
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedType, setSelectedType] = useState<string>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingAccount, setEditingAccount] = useState<AccountItem | null>(null);

    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(value);
    };

    const getAccountBadge = (type: string) => {
        switch (type) {
            case 'bank':
                return {
                    icon: <Banknote className="h-5 w-5 text-slate-900" />,
                    label: 'Bank Account'
                };
            case 'wallet':
                return {
                    icon: <Smartphone className="h-5 w-5 text-slate-900" />,
                    label: 'Digital Wallet'
                };
            case 'credit_card':
                return {
                    icon: <CreditCard className="h-5 w-5 text-slate-900" />,
                    label: 'Credit Card'
                };
            default:
                return {
                    icon: <Wallet className="h-5 w-5 text-emerald-800" />,
                    label: 'Liquid Cash'
                };
        }
    };

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        name: '',
        type: 'bank',
        provider: '',
        account_number: '',
        initial_balance: '0',
        currency: 'BDT',
        color: '#0f172a',
        is_active: true,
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
            initial_balance: acc.balance ? acc.balance.toString() : '0',
            currency: acc.currency || 'BDT',
            color: acc.color || '#0f172a',
            is_active: acc.is_active,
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
            put(route('accounts.update', editingAccount.id), {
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

    return (
        <AppLayout header="Accounts Portfolio">
            <Head title="Accounts Portfolio" />

            <div className="space-y-8">
                {/* Header Title & Add Account CTA */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">ASSET ARCHITECTURE</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Your Accounts Portfolio</h2>
                    </div>
                    <button
                        onClick={openAddModal}
                        className="px-5 py-3 bg-slate-900 text-white text-xs font-mono font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors inline-flex items-center gap-2 cursor-pointer self-start sm:self-auto"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Add New Account</span>
                    </button>
                </div>

                {/* Consolidated Balance Sheet Hero Banner */}
                <div className="border-2 border-slate-900 bg-white p-8 space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
                        <div className="md:col-span-6 space-y-2">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                CONSOLIDATED LIQUID POSITION
                            </span>
                            <div className="text-4xl sm:text-5xl font-mono font-bold text-slate-900 tabular-nums">
                                {formatCurrency(netWorth || totalLiquidAssets)}
                            </div>
                            <p className="text-xs font-sans text-slate-600">
                                Total consolidated funds across <strong className="text-slate-900">{accounts.length} linked accounts</strong>.
                            </p>
                        </div>

                        <div className="md:col-span-6 grid grid-cols-2 gap-4 border-t md:border-t-0 md:border-l-2 border-slate-200 pt-6 md:pt-0 md:pl-8 text-xs font-mono">
                            {summary.map((item) => (
                                <div key={item.type} className="p-3 border border-slate-200 bg-[#FBFBFA]">
                                    <span className="text-slate-500 uppercase block">{item.type}s</span>
                                    <span className="text-base font-bold text-slate-900 tabular-nums block mt-1">{formatCurrency(item.total_balance)}</span>
                                    <span className="text-slate-500">{item.count} Active</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Search & Type Filter Toolbar */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-2">
                    {/* Filter Tabs */}
                    <div className="flex items-center border border-slate-900 text-xs font-mono">
                        {['all', 'bank', 'wallet', 'credit_card', 'cash'].map((type) => (
                            <button
                                key={type}
                                onClick={() => setSelectedType(type)}
                                className={`px-4 py-2 uppercase font-bold transition-colors cursor-pointer ${
                                    selectedType === type
                                        ? 'bg-slate-900 text-white'
                                        : 'bg-white text-slate-700 hover:bg-slate-50'
                                }`}
                            >
                                {type === 'all' ? `All (${accounts.length})` : type.replace('_', ' ')}
                            </button>
                        ))}
                    </div>

                    {/* Search Field */}
                    <div className="relative w-full md:w-72">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search accounts..."
                            className="h-10 w-full border border-slate-300 bg-[#FBFBFA] pl-10 pr-8 text-xs font-mono focus:border-slate-900 focus:outline-none"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-900"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Accounts Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {filteredAccounts.map((account) => {
                        const styleInfo = getAccountBadge(account.type);

                        return (
                            <div
                                key={account.id}
                                className="border-2 border-slate-900 bg-white p-6 space-y-6 flex flex-col justify-between"
                            >
                                <div>
                                    <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 border border-slate-300 bg-[#FBFBFA] flex items-center justify-center">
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
                                                onClick={() => openEditModal(account)}
                                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                                title="Edit Account"
                                            >
                                                <Edit2 className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteAccount(account)}
                                                className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                                title="Delete Account"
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

                                <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs font-mono">
                                    <div className="flex items-center gap-2">
                                        <span className="text-slate-500">{account.currency || 'BDT'}</span>
                                        {account.include_in_net_worth && (
                                            <span className="text-[10px] font-bold text-emerald-800 border border-emerald-300 bg-emerald-50 px-2 py-0.5">
                                                Net Worth
                                            </span>
                                        )}
                                    </div>

                                    <Link
                                        href={route('accounts.show', account.id)}
                                        className="font-bold text-slate-900 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <span>Details</span>
                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                    </Link>
                                </div>
                            </div>
                        );
                    })}

                    {filteredAccounts.length === 0 && (
                        <div className="col-span-full border-2 border-slate-900 bg-white p-12 text-center space-y-4">
                            <div className="h-12 w-12 border border-slate-900 bg-[#FBFBFA] text-slate-900 mx-auto flex items-center justify-center font-mono font-bold">
                                ?
                            </div>
                            <h4 className="font-serif text-xl font-bold text-slate-900">No Matching Accounts Found</h4>
                            <p className="text-xs text-slate-600 max-w-sm mx-auto font-sans">
                                Try adjusting your search query or filter criteria.
                            </p>
                            <button
                                onClick={() => { setSearchQuery(''); setSelectedType('all'); }}
                                className="px-4 py-2.5 bg-slate-900 text-white text-xs font-mono font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors"
                            >
                                Reset Filters
                            </button>
                        </div>
                    )}
                </div>

                {/* Create / Edit Account Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={handleSubmitAccount} className="p-8 space-y-6 bg-white border-2 border-slate-900">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">CONFIGURATION</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">
                                    {editingAccount ? 'Edit Account Configuration' : 'Add New Financial Account'}
                                </h2>
                            </div>
                            <button type="button" onClick={closeModal} className="p-1 text-slate-500 hover:text-slate-900">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div>
                            <InputLabel value="Account Type" />
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border border-slate-900 text-xs font-mono mt-1">
                                {['bank', 'wallet', 'credit_card', 'cash'].map((t) => (
                                    <button
                                        key={t}
                                        type="button"
                                        onClick={() => setData('type', t)}
                                        className={`py-2 px-3 uppercase font-bold transition-colors ${
                                            data.type === t ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                        }`}
                                    >
                                        {t.replace('_', ' ')}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="name" value="Account Name" />
                                <TextInput
                                    id="name"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Dutch Bangla Salary Account, bKash Primary"
                                    required
                                />
                                <InputError message={errors.name} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="provider" value="Provider / Bank Name" />
                                <TextInput
                                    id="provider"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.provider}
                                    onChange={(e) => setData('provider', e.target.value)}
                                    placeholder="e.g. DBBL, bKash, Nagad"
                                />
                                <InputError message={errors.provider} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="account_number" value="Account Number / Mask" />
                                <TextInput
                                    id="account_number"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.account_number}
                                    onChange={(e) => setData('account_number', e.target.value)}
                                    placeholder="e.g. 110-100-XXXX"
                                />
                                <InputError message={errors.account_number} className="mt-1.5" />
                            </div>

                            <div className="md:col-span-2">
                                <InputLabel htmlFor="initial_balance" value={editingAccount ? "Current Balance (BDT)" : "Initial Opening Balance (BDT)"} />
                                <div className="flex items-center border border-slate-300 bg-[#FBFBFA] px-4 py-2 mt-1">
                                    <span className="text-xl font-mono font-bold text-slate-500 mr-2">৳</span>
                                    <input
                                        id="initial_balance"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-2xl font-mono font-bold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                        value={data.initial_balance}
                                        onChange={(e) => setData('initial_balance', e.target.value)}
                                        placeholder="0.00"
                                        required
                                    />
                                </div>
                                <InputError message={errors.initial_balance} className="mt-1.5" />
                            </div>

                            <div className="md:col-span-2 pt-2">
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <Checkbox
                                        name="include_in_net_worth"
                                        checked={data.include_in_net_worth}
                                        onChange={(e) => setData('include_in_net_worth', e.target.checked)}
                                    />
                                    <span className="text-xs font-mono font-semibold text-slate-700">Include this balance in overall Net Worth calculations</span>
                                </label>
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
                                {editingAccount ? 'Save Account Changes' : 'Create Account'}
                            </button>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
