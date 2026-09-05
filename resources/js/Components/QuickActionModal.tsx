import { useState, useEffect } from 'react';
import Modal from '@/Components/Modal';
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
import CategoryModal from '@/Components/CategoryModal';

export type QuickActionType = 'expense' | 'income' | 'transfer' | 'topup' | 'transaction';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    initialTab?: QuickActionType;
}

export default function QuickActionModal({ isOpen, onClose, initialTab = 'expense' }: Props) {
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
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">EXPRESS LEDGER ENTRY</span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">Quick Entry</h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 text-slate-500 hover:text-slate-900"
                        aria-label="Close modal"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Tab selector */}
                <div className="flex border border-slate-900 text-xs font-mono">
                    <button
                        type="button"
                        onClick={() => handleTabChange('expense')}
                        aria-pressed={activeTab === 'expense' || activeTab === 'transaction'}
                        className={`flex-1 py-2 font-bold uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === 'expense' || activeTab === 'transaction'
                                ? 'bg-slate-900 text-white'
                                : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                        <span>Expense</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('income')}
                        aria-pressed={activeTab === 'income' || activeTab === 'topup'}
                        className={`flex-1 py-2 font-bold uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === 'income' || activeTab === 'topup'
                                ? 'bg-slate-900 text-white'
                                : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        <ArrowDownLeft className="h-3.5 w-3.5" />
                        <span>Income</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => handleTabChange('transfer')}
                        aria-pressed={activeTab === 'transfer'}
                        className={`flex-1 py-2 font-bold uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                            activeTab === 'transfer'
                                ? 'bg-slate-900 text-white'
                                : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Transfer</span>
                    </button>
                </div>

                <div className="space-y-4 font-mono text-xs">
                    {/* Amount Input */}
                    <div>
                        <InputLabel htmlFor="quick_amount" value="Amount (BDT)" />
                        <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                            <span className="text-xl font-bold text-slate-500 mr-2">৳</span>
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
                            className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none"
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
                                className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none"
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
                                className="w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 font-bold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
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
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 border border-slate-300 text-slate-700 uppercase font-bold hover:border-slate-900 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={processing}
                        className="px-5 py-2 bg-slate-900 text-white uppercase font-bold hover:bg-slate-800 transition-colors"
                    >
                        Execute Quick Entry
                    </button>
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
