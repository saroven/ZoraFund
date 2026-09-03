import { useState, useEffect } from 'react';
import Modal from '@/Components/Modal';
import { 
    ArrowUpRight, 
    ArrowDownLeft, 
    RefreshCw, 
    X, 
    PlusCircle
} from 'lucide-react';
import { useForm, usePage } from '@inertiajs/react';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';

export type QuickActionType = 'expense' | 'income' | 'transfer' | 'topup' | 'request' | 'transaction';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    initialTab?: QuickActionType;
}

export default function QuickActionModal({ isOpen, onClose, initialTab = 'expense' }: Props) {
    const { accounts = [] } = usePage().props as any;

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        account_id: '',
        to_account_id: '',
        category_id: '',
        type: 'debit', // 'debit' | 'credit' | 'transfer'
        amount: '',
        description: '',
        payee: '',
        transaction_date: new Date().toISOString().split('T')[0],
        reference: '',
        notes: 'Recorded via Quick Actions',
    });

    const [activeTab, setActiveTab] = useState<QuickActionType>(initialTab);

    useEffect(() => {
        if (isOpen) {
            reset();
            clearErrors();
            const normalizedTab = initialTab === 'topup' ? 'income' : initialTab === 'transaction' ? 'expense' : initialTab;
            const defaultType = normalizedTab === 'income' ? 'credit' : normalizedTab === 'transfer' ? 'transfer' : 'debit';
            setData((prev) => ({
                ...prev,
                type: defaultType,
                account_id: accounts.length > 0 ? accounts[0].id : '',
            }));
            setActiveTab(normalizedTab);
        }
    }, [isOpen, initialTab, accounts]);

    const handleTabChange = (tab: QuickActionType) => {
        setActiveTab(tab);
        const newType = tab === 'income' || tab === 'topup' ? 'credit' : tab === 'transfer' ? 'transfer' : 'debit';
        setData('type', newType);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('transactions.store'), {
            onSuccess: () => {
                reset();
                onClose();
            },
        });
    };

    return (
        <Modal show={isOpen} onClose={onClose} maxWidth="lg">
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                    <div>
                        <h3 className="text-lg font-bold text-slate-900 tracking-tight">Quick Action</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Instant live record creation across your accounts</p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Tab selector */}
                <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100/80 rounded-2xl text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => handleTabChange('expense')}
                        className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'expense' || activeTab === 'transaction'
                                ? 'bg-white text-rose-600 shadow-xs font-bold'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <ArrowUpRight className="h-4 w-4" />
                        <span>Expense</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('income')}
                        className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'income' || activeTab === 'topup'
                                ? 'bg-white text-emerald-600 shadow-xs font-bold'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <ArrowDownLeft className="h-4 w-4" />
                        <span>Income / Top Up</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('transfer')}
                        className={`py-2 px-2 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'transfer'
                                ? 'bg-white text-indigo-600 shadow-xs font-bold'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <RefreshCw className="h-4 w-4" />
                        <span>Transfer</span>
                    </button>
                </div>

                <div className="space-y-4">
                    {/* Amount Input */}
                    <div>
                        <InputLabel htmlFor="quick_amount" value="Amount (BDT)" />
                        <div className="relative flex items-center bg-slate-50/80 border border-slate-200 rounded-2xl px-4 py-2 focus-within:bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/20 transition-all shadow-2xs">
                            <span className="text-xl font-bold text-slate-400 mr-2">৳</span>
                            <input
                                id="quick_amount"
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={data.amount}
                                onChange={(e) => setData('amount', e.target.value)}
                                className="w-full bg-transparent text-2xl font-black tabular-nums font-sans text-slate-900 border-none outline-none focus:ring-0 p-0"
                                required
                                autoFocus
                            />
                        </div>
                        <InputError message={errors.amount} className="mt-1.5" />
                    </div>

                    {/* Account Source */}
                    <div>
                        <InputLabel htmlFor="quick_account" value={activeTab === 'transfer' ? 'From Account' : 'Account'} />
                        <select
                            id="quick_account"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none cursor-pointer"
                            value={data.account_id}
                            onChange={(e) => setData('account_id', e.target.value)}
                            required
                        >
                            <option value="">Select Account</option>
                            {Array.isArray(accounts) && accounts.map((acc: any) => (
                                <option key={acc.id} value={acc.id}>{acc.name} ({acc.type})</option>
                            ))}
                        </select>
                        <InputError message={errors.account_id} className="mt-1.5" />
                    </div>

                    {/* Destination Account for Transfer */}
                    {activeTab === 'transfer' && (
                        <div>
                            <InputLabel htmlFor="quick_to_account" value="To Destination Account" />
                            <select
                                id="quick_to_account"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all outline-none cursor-pointer"
                                value={data.to_account_id}
                                onChange={(e) => setData('to_account_id', e.target.value)}
                                required
                            >
                                <option value="">Select Destination Account</option>
                                {Array.isArray(accounts) && accounts.filter((acc: any) => acc.id !== data.account_id).map((acc: any) => (
                                    <option key={acc.id} value={acc.id}>{acc.name} ({acc.type})</option>
                                ))}
                            </select>
                            <InputError message={errors.to_account_id} className="mt-1.5" />
                        </div>
                    )}

                    {/* Description */}
                    <div>
                        <InputLabel htmlFor="quick_description" value="Description / Note" />
                        <TextInput
                            id="quick_description"
                            type="text"
                            className="w-full"
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="e.g. Coffee payment, Salary deposit, Wallet transfer"
                        />
                        <InputError message={errors.description} className="mt-1.5" />
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                    <SecondaryButton onClick={onClose} type="button">
                        Cancel
                    </SecondaryButton>
                    <PrimaryButton disabled={processing}>
                        Execute Quick Action
                    </PrimaryButton>
                </div>
            </form>
        </Modal>
    );
}
