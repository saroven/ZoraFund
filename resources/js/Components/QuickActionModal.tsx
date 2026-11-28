import { useState, useEffect } from 'react';
import Modal from '@/Components/Modal';
import { MotionTabPill } from '@/Components/Motion/MotionPrimitives';
import { 
    ArrowUpRight, 
    ArrowDownLeft, 
    RefreshCw, 
    X,
    Plus
} from 'lucide-react';
import { useForm, usePage } from '@inertiajs/react';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import CategoryModal from '@/Components/CategoryModal';
import { useCurrency } from '@/hooks/useCurrency';

export type QuickActionType = 'expense' | 'income' | 'transfer' | 'topup' | 'transaction';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    initialTab?: QuickActionType;
}

export default function QuickActionModal({ isOpen, onClose, initialTab = 'expense' }: Props) {
    const { currency, symbol } = useCurrency();
    const { accounts = [], categories = [] } = usePage().props as any;

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        account_id: '',
        to_account_id: '',
        category_id: '',
        type: 'debit',
        amount: '',
        description: '',
        payee: '',
        transaction_date: new Date().toISOString().split('T')[0],
        reference: '',
        notes: 'Recorded via Quick Action',
    });

    const [activeTab, setActiveTab] = useState<QuickActionType>(initialTab);
    const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

    const categoryOptions = (Array.isArray(categories) ? categories : []).filter((cat: any) => {
        if (activeTab === 'income' || activeTab === 'topup') {
            return cat.type === 'income' || cat.type === 'credit';
        }
        if (activeTab === 'expense' || activeTab === 'transaction') {
            return cat.type === 'expense' || cat.type === 'debit';
        }
        return true;
    });

    const finalCategoryList = categoryOptions.length > 0 ? categoryOptions : (Array.isArray(categories) ? categories : []);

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
            <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white font-sans">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">Express Entry</span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">Quick Entry</h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                        aria-label="Close modal"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Tab selector */}
                <div className="flex p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-medium">
                    <button
                        type="button"
                        onClick={() => handleTabChange('expense')}
                        aria-pressed={activeTab === 'expense' || activeTab === 'transaction'}
                        className={`relative flex-1 py-2 rounded-lg font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === 'expense' || activeTab === 'transaction'
                                ? 'text-white'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        {(activeTab === 'expense' || activeTab === 'transaction') && (
                            <MotionTabPill layoutId="quick-action-tab" className="bg-slate-900 rounded-lg shadow-xs" />
                        )}
                        <ArrowUpRight className="relative z-10 h-3.5 w-3.5" />
                        <span className="relative z-10">Expense</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('income')}
                        aria-pressed={activeTab === 'income' || activeTab === 'topup'}
                        className={`relative flex-1 py-2 rounded-lg font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === 'income' || activeTab === 'topup'
                                ? 'text-white'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        {(activeTab === 'income' || activeTab === 'topup') && (
                            <MotionTabPill layoutId="quick-action-tab" className="bg-slate-900 rounded-lg shadow-xs" />
                        )}
                        <ArrowDownLeft className="relative z-10 h-3.5 w-3.5" />
                        <span className="relative z-10">Income</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('transfer')}
                        aria-pressed={activeTab === 'transfer'}
                        className={`relative flex-1 py-2 rounded-lg font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === 'transfer'
                                ? 'text-white'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        {activeTab === 'transfer' && (
                            <MotionTabPill layoutId="quick-action-tab" className="bg-slate-900 rounded-lg shadow-xs" />
                        )}
                        <RefreshCw className="relative z-10 h-3.5 w-3.5" />
                        <span className="relative z-10">Transfer</span>
                    </button>
                </div>

                <div className="space-y-4 text-xs">
                    {/* Amount Input */}
                    <div>
                        <InputLabel htmlFor="quick_amount" value={`Amount (${currency})`} />
                        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 mt-1 focus-within:border-slate-900 focus-within:bg-white transition-colors">
                            <span className="text-xl font-bold text-slate-400 mr-2">{symbol}</span>
                            <input
                                id="quick_amount"
                                type="number"
                                step="0.01"
                                placeholder="0.00"
                                value={data.amount}
                                onChange={(e) => setData('amount', e.target.value)}
                                className="w-full bg-transparent text-2xl font-bold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                required
                            />
                        </div>
                        <InputError message={errors.amount} className="mt-1.5" />
                    </div>

                    {/* Account Source */}
                    <div>
                        <InputLabel htmlFor="quick_account" value={activeTab === 'transfer' ? 'From Account' : 'Account'} />
                        <select
                            id="quick_account"
                            className="form-select"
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
                    {activeTab === 'transfer' ? (
                        <div>
                            <InputLabel htmlFor="quick_to_account" value="To Destination Account" />
                            <select
                                id="quick_to_account"
                                className="form-select"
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
                    ) : (
                        <div>
                            <div className="flex items-center justify-between">
                                <InputLabel htmlFor="quick_category" value="Category" />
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
                                id="quick_category"
                                className="form-select"
                                value={data.category_id}
                                onChange={(e) => setData('category_id', e.target.value)}
                            >
                                <option value="">Select Category</option>
                                {finalCategoryList.map((cat: any) => (
                                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                                ))}
                            </select>
                            <InputError message={errors.category_id} className="mt-1.5" />
                        </div>
                    )}

                    {/* Description */}
                    <div>
                        <InputLabel htmlFor="quick_description" value="Description / Note" />
                        <TextInput
                            id="quick_description"
                            type="text"
                            className="w-full mt-1"
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            placeholder="e.g. Coffee payment, Salary deposit, Wallet transfer"
                        />
                        <InputError message={errors.description} className="mt-1.5" />
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                    <SecondaryButton type="button" onClick={onClose}>
                        Cancel
                    </SecondaryButton>
                    <PrimaryButton type="submit" disabled={processing}>
                        Execute Quick Entry
                    </PrimaryButton>
                </div>
            </form>

            <CategoryModal
                isOpen={isCategoryModalOpen}
                onClose={() => setIsCategoryModalOpen(false)}
                defaultType={activeTab === 'income' || activeTab === 'topup' ? 'income' : 'expense'}
            />
        </Modal>
    );
}
