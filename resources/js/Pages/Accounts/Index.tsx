import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, useForm, router } from '@inertiajs/react';
import {
    Plus,
    Wallet,
    Banknote,
    CreditCard,
    Smartphone,
    Search,
    ArrowUpRight,
    Shield,
    Edit2,
    Trash2,
    X
} from 'lucide-react';
import { useState, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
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
                    icon: <Banknote className="h-5 w-5 text-indigo-600" />,
                    label: 'Bank Account'
                };
            case 'wallet':
                return {
                    icon: <Smartphone className="h-5 w-5 text-rose-600" />,
                    label: 'Digital Wallet'
                };
            case 'credit_card':
                return {
                    icon: <CreditCard className="h-5 w-5 text-purple-600" />,
                    label: 'Credit Card'
                };
            default:
                return {
                    icon: <Wallet className="h-5 w-5 text-emerald-600" />,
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
        color: '#4f46e5',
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
            color: acc.color || '#4f46e5',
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

    // Filter accounts dynamically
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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Your Accounts Portfolio</h2>
                        <p className="text-xs text-slate-500 mt-0.5">Centralized management of banks, mobile wallets, credit cards, and cash funds</p>
                    </div>
                    <button
                        onClick={openAddModal}
                        className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs self-start sm:self-auto"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Add New Account</span>
                    </button>
                </div>

                {/* Net Worth Summary Hero Banner */}
                <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-xl">
                        <div className="flex items-center gap-2">
                            <span className="p-1.5 rounded-lg bg-indigo-500/20 text-indigo-300">
                                <Shield className="h-4 w-4" />
                            </span>
                            <span className="text-xs font-bold uppercase tracking-wider text-slate-300">Net Position & Assets</span>
                        </div>
                        <h3 className="text-3xl sm:text-4xl font-black tabular-nums font-sans text-white tracking-tight">
                            {formatCurrency(netWorth || totalLiquidAssets)}
                        </h3>
                        <p className="text-xs text-slate-300">
                            Total consolidated liquid funds across <strong className="text-white">{accounts.length} linked accounts</strong>.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 sm:flex items-center gap-4 bg-slate-800/80 p-4 rounded-2xl border border-slate-700/60">
                        {summary.map((item) => (
                            <div key={item.type} className="px-3 border-r last:border-r-0 border-slate-700">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{item.type}s</p>
                                <p className="text-base font-bold text-white tabular-nums font-sans mt-0.5">{formatCurrency(item.total_balance)}</p>
                                <p className="text-[10px] text-slate-400">{item.count} Active</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Search & Type Filter Toolbar */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    {/* Filter Tabs */}
                    <div className="flex items-center gap-1 p-1 bg-slate-100/80 rounded-2xl overflow-x-auto no-scrollbar text-xs font-semibold">
                        <button
                            onClick={() => setSelectedType('all')}
                            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                                selectedType === 'all'
                                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            All ({accounts.length})
                        </button>
                        <button
                            onClick={() => setSelectedType('bank')}
                            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                                selectedType === 'bank'
                                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            Banks
                        </button>
                        <button
                            onClick={() => setSelectedType('wallet')}
                            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                                selectedType === 'wallet'
                                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            Wallets
                        </button>
                        <button
                            onClick={() => setSelectedType('credit_card')}
                            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                                selectedType === 'credit_card'
                                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            Credit Cards
                        </button>
                        <button
                            onClick={() => setSelectedType('cash')}
                            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                                selectedType === 'cash'
                                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            Cash
                        </button>
                    </div>

                    {/* Search Field */}
                    <div className="relative w-full md:w-72">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search accounts..."
                            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50/80 pl-10 pr-8 text-xs font-medium focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all placeholder:text-slate-400 outline-none"
                        />
                        {searchQuery && (
                            <button
                                onClick={() => setSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600"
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
                                className="group bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all duration-200 flex flex-col justify-between"
                            >
                                <div>
                                    {/* Top Info */}
                                    <div className="flex items-start justify-between">
                                        <div className="flex items-center gap-3.5">
                                            <div
                                                className="h-12 w-12 rounded-2xl flex items-center justify-center shadow-xs border border-slate-100 bg-slate-50"
                                                style={{ backgroundColor: account.color ? `${account.color}15` : undefined }}
                                            >
                                                {styleInfo.icon}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors text-sm">
                                                    {account.name}
                                                </h4>
                                                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mt-0.5">
                                                    {account.provider || account.type}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-1.5">
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                                account.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' : 'bg-slate-100 text-slate-500'
                                            }`}>
                                                {account.is_active ? 'Active' : 'Inactive'}
                                            </span>

                                            {/* Action Dropdown Buttons */}
                                            <button
                                                onClick={() => openEditModal(account)}
                                                className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                                                title="Edit Account"
                                            >
                                                <Edit2 className="h-3.5 w-3.5" />
                                            </button>
                                            <button
                                                onClick={() => handleDeleteAccount(account)}
                                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                title="Delete Account"
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                        </div>
                                    </div>

                                    {/* Balance */}
                                    <div className="my-6">
                                        <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider">Current Balance</p>
                                        <h3 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 tabular-nums font-sans tracking-tight">
                                            {formatCurrency(account.balance)}
                                        </h3>
                                    </div>
                                </div>

                                {/* Footer & Action Drawer Trigger */}
                                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="text-slate-400 font-semibold">{account.currency || 'BDT'}</span>
                                        {account.include_in_net_worth && (
                                            <span className="text-[10px] text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded-full">
                                                Net Worth
                                            </span>
                                        )}
                                    </div>

                                    <Link
                                        href={route('accounts.show', account.id)}
                                        className="font-bold text-indigo-600 hover:text-indigo-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <span>View Details</span>
                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                    </Link>
                                </div>
                            </div>
                        );
                    })}

                    {filteredAccounts.length === 0 && (
                        <div className="col-span-full bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-3">
                            <div className="h-12 w-12 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                                <Search className="h-6 w-6" />
                            </div>
                            <h4 className="text-base font-bold text-slate-900">No Matching Accounts Found</h4>
                            <p className="text-xs text-slate-500 max-w-sm mx-auto">
                                Try adjusting your search query or filter criteria.
                            </p>
                            <button
                                onClick={() => { setSearchQuery(''); setSelectedType('all'); }}
                                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors"
                            >
                                Reset Filters
                            </button>
                        </div>
                    )}
                </div>

                {/* Create / Edit Account Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={handleSubmitAccount} className="p-6 sm:p-8 space-y-6">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                                    {editingAccount ? 'Edit Account Configuration' : 'Add New Financial Account'}
                                </h2>
                                <p className="text-xs text-slate-500 mt-0.5">
                                    {editingAccount ? 'Update account details, provider parameters, and net position inclusion.' : 'Link a bank account, mobile wallet, or cash fund to your portfolio.'}
                                </p>
                            </div>
                            <button type="button" onClick={closeModal} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors">
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        {/* Account Type Selector Pills */}
                        <div>
                            <InputLabel value="Account Type" />
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1 bg-slate-100/80 rounded-2xl">
                                <button
                                    type="button"
                                    onClick={() => setData('type', 'bank')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                        data.type === 'bank' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <Banknote className="h-4 w-4" />
                                    <span>Bank</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setData('type', 'wallet')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                        data.type === 'wallet' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <Smartphone className="h-4 w-4" />
                                    <span>Wallet</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setData('type', 'credit_card')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                        data.type === 'credit_card' ? 'bg-white text-purple-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <CreditCard className="h-4 w-4" />
                                    <span>Card</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setData('type', 'cash')}
                                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                        data.type === 'cash' ? 'bg-white text-emerald-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                >
                                    <Wallet className="h-4 w-4" />
                                    <span>Cash</span>
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Account Name */}
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="name" value="Account Name" />
                                <TextInput
                                    id="name"
                                    type="text"
                                    className="w-full"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Dutch Bangla Salary Account, bKash Primary"
                                    required
                                    autoFocus
                                />
                                <InputError message={errors.name} className="mt-1.5" />
                            </div>

                            {/* Provider */}
                            <div>
                                <InputLabel htmlFor="provider" value="Provider / Bank Name" />
                                <TextInput
                                    id="provider"
                                    type="text"
                                    className="w-full"
                                    value={data.provider}
                                    onChange={(e) => setData('provider', e.target.value)}
                                    placeholder="e.g. DBBL, bKash, Nagad, BRAC Bank"
                                />
                                <InputError message={errors.provider} className="mt-1.5" />
                            </div>

                            {/* Account Number */}
                            <div>
                                <InputLabel htmlFor="account_number" value="Account Number / Mask" />
                                <TextInput
                                    id="account_number"
                                    type="text"
                                    className="w-full"
                                    value={data.account_number}
                                    onChange={(e) => setData('account_number', e.target.value)}
                                    placeholder="e.g. 110-100-XXXX"
                                />
                                <InputError message={errors.account_number} className="mt-1.5" />
                            </div>

                            {/* Initial Balance */}
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="initial_balance" value={editingAccount ? "Current Balance (BDT)" : "Initial Opening Balance (BDT)"} />
                                <div className="relative flex items-center bg-slate-50/80 border border-slate-200 rounded-2xl px-4 py-2 focus-within:bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all shadow-2xs">
                                    <span className="text-xl font-bold text-slate-400 mr-2">৳</span>
                                    <input
                                        id="initial_balance"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-2xl font-black tabular-nums font-sans text-slate-900 border-none outline-none focus:ring-0 p-0"
                                        value={data.initial_balance}
                                        onChange={(e) => setData('initial_balance', e.target.value)}
                                        placeholder="0.00"
                                        required
                                    />
                                </div>
                                <InputError message={errors.initial_balance} className="mt-1.5" />
                            </div>

                            {/* Include Net Worth Checkbox */}
                            <div className="md:col-span-2 pt-2">
                                <label className="flex items-center gap-3 cursor-pointer">
                                    <Checkbox
                                        name="include_in_net_worth"
                                        checked={data.include_in_net_worth}
                                        onChange={(e) => setData('include_in_net_worth', e.target.checked)}
                                    />
                                    <span className="text-xs font-semibold text-slate-700">Include this account balance in overall Net Position calculation</span>
                                </label>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                            <SecondaryButton onClick={closeModal} type="button">
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton disabled={processing}>
                                {editingAccount ? 'Save Account Changes' : 'Create Account'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
