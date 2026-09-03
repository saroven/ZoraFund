import { useState, useEffect } from 'react';
import Modal from '@/Components/Modal';
import { 
    ArrowUpRight, 
    ArrowDownLeft, 
    Send, 
    PlusCircle, 
    X, 
    Check, 
    CreditCard, 
    Wallet,
    DollarSign
} from 'lucide-react';
import { Link } from '@inertiajs/react';

export type QuickActionType = 'topup' | 'transfer' | 'request' | 'transaction';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    initialTab?: QuickActionType;
}

export default function QuickActionModal({ isOpen, onClose, initialTab = 'transfer' }: Props) {
    const [activeTab, setActiveTab] = useState<QuickActionType>(initialTab);
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const [recipient, setRecipient] = useState('');
    const [submitted, setSubmitted] = useState(false);

    useEffect(() => {
        if (isOpen) {
            setActiveTab(initialTab);
            setAmount('');
            setNote('');
            setRecipient('');
            setSubmitted(false);
        }
    }, [isOpen, initialTab]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitted(true);
        setTimeout(() => {
            setSubmitted(false);
            onClose();
        }, 1200);
    };

    return (
        <Modal show={isOpen} onClose={onClose} maxWidth="md">
            <div className="p-6 relative bg-white rounded-2xl">
                <button
                    onClick={onClose}
                    className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                    <X className="h-5 w-5" />
                </button>

                <div className="mb-6">
                    <h3 className="text-lg font-bold text-slate-900">Quick Actions</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Instant financial operations & management</p>
                </div>

                {/* Tab selector */}
                <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-xl mb-6 text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => setActiveTab('topup')}
                        className={`py-2 px-1.5 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'topup'
                                ? 'bg-white text-slate-900 shadow-xs font-bold'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <PlusCircle className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Top Up</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('transfer')}
                        className={`py-2 px-1.5 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'transfer'
                                ? 'bg-white text-slate-900 shadow-xs font-bold'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <Send className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Transfer</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('request')}
                        className={`py-2 px-1.5 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'request'
                                ? 'bg-white text-slate-900 shadow-xs font-bold'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <ArrowDownLeft className="h-3.5 w-3.5 text-blue-600" />
                        <span>Request</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveTab('transaction')}
                        className={`py-2 px-1.5 rounded-lg flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer ${
                            activeTab === 'transaction'
                                ? 'bg-white text-slate-900 shadow-xs font-bold'
                                : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        <ArrowUpRight className="h-3.5 w-3.5 text-rose-600" />
                        <span>Add Txn</span>
                    </button>
                </div>

                {submitted ? (
                    <div className="py-10 text-center space-y-3">
                        <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                            <Check className="h-6 w-6" />
                        </div>
                        <h4 className="text-base font-bold text-slate-900">Action Processed</h4>
                        <p className="text-xs text-slate-500">Your quick transaction update has been completed.</p>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                                Amount (BDT)
                            </label>
                            <div className="relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">৳</span>
                                <input
                                    type="number"
                                    placeholder="0.00"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-slate-200 text-slate-900 font-mono text-base font-semibold focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                                    required
                                    autoFocus
                                />
                            </div>
                        </div>

                        {activeTab === 'transfer' && (
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">
                                    Recipient Account / Name
                                </label>
                                <input
                                    type="text"
                                    placeholder="Enter account or contact"
                                    value={recipient}
                                    onChange={(e) => setRecipient(e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                                    required
                                />
                            </div>
                        )}

                        {activeTab === 'request' && (
                            <div>
                                <label className="block text-xs font-semibold text-slate-600 mb-1">
                                    Request From (Contact / Phone / Email)
                                </label>
                                <input
                                    type="text"
                                    placeholder="Enter recipient info"
                                    value={recipient}
                                    onChange={(e) => setRecipient(e.target.value)}
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                                    required
                                />
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">
                                Note / Reference (Optional)
                            </label>
                            <input
                                type="text"
                                placeholder="Add a description"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                            />
                        </div>

                        <div className="pt-2 flex items-center justify-between gap-3">
                            {activeTab === 'transaction' ? (
                                <Link
                                    href={route('transactions.create')}
                                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
                                >
                                    Full Transaction Form &rarr;
                                </Link>
                            ) : (
                                <span className="text-[11px] text-slate-400">Instant local update</span>
                            )}
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-colors shadow-xs cursor-pointer"
                                >
                                    {activeTab === 'topup' && 'Confirm Top Up'}
                                    {activeTab === 'transfer' && 'Execute Transfer'}
                                    {activeTab === 'request' && 'Send Request'}
                                    {activeTab === 'transaction' && 'Save Transaction'}
                                </button>
                            </div>
                        </div>
                    </form>
                )}
            </div>
        </Modal>
    );
}
