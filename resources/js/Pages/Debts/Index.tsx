import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { Plus, CreditCard, Edit2, Trash2, X, DollarSign, AlertCircle, Percent, Clock, Calendar, Landmark, Calculator } from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import DataView, { Column } from '@/Components/DataView';
import DatePicker from '@/Components/DatePicker';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import StatusPill from '@/Components/StatusPill';
import ProgressBar from '@/Components/ProgressBar';
import LoansSubNav from '@/Components/LoansSubNav';
import PayoffSimulator from './Components/PayoffSimulator';
import ConfirmDialog from '@/Components/ConfirmDialog';
import { useCurrency } from '@/hooks/useCurrency';

interface Debt {
    id: string;
    name: string;
    type: 'credit_card' | 'personal_loan' | 'mortgage' | 'car_loan' | 'student_loan' | 'other';
    lender_name: string | null;
    total_amount: number;
    current_balance: number;
    interest_rate: number | null;
    minimum_payment: number | null;
    next_payment_date: string | null;
    start_date: string | null;
    tenure_months: number | null;
    last_paid_at: string | null;
    is_overdue?: boolean;
    days_until_due?: number | null;
    status: 'active' | 'paid_off' | 'paused';
    color: string | null;
    notes: string | null;
    paid_amount: number;
    payoff_percentage: number;
    is_paid_off: boolean;
    estimated_monthly_interest: number;
    payments?: any[];
    linked_account_id?: string | null;
}

interface Summary {
    total_debts: number;
    active_debts: number;
    paid_off_debts: number;
    total_liabilities: number;
    total_paid_principal: number;
    monthly_minimums: number;
    weighted_apr: number;
}

interface ContactOption {
    id: string;
    name: string;
    phone: string | null;
    relationship: string | null;
}

interface Props {
    debts: Debt[];
    summary: Summary;
    accounts?: any[];
    contacts?: ContactOption[];
}

export default function Index({ debts = [], summary, accounts: propAccounts, contacts = [] }: Props) {
    const { currency, symbol, format } = useCurrency();
    const pageProps = usePage().props as any;
    const { url } = usePage();
    const accounts = propAccounts || pageProps.accounts || [];

    const subscription = pageProps.subscription;
    const maxDebts = subscription?.entitlements?.max_debts ?? 3;
    const activeDebtsCount = summary?.active_debts ?? debts.filter((d) => d.status === 'active').length;
    const isLimitReached = maxDebts !== -1 && activeDebtsCount >= maxDebts;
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
    const [selectedTab, setSelectedTab] = useState<string>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingDebt, setEditingDebt] = useState<Debt | null>(null);

    // Payment Modal State
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [paymentDebt, setPaymentDebt] = useState<Debt | null>(null);
    const paymentForm = useForm({
        amount: '',
        account_id: '',
    });

    // History Modal State
    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [historyDebt, setHistoryDebt] = useState<Debt | null>(null);

    // Payoff Simulator State
    const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);

    const openHistoryModal = (debt: Debt) => {
        setHistoryDebt(debt);
        setIsHistoryModalOpen(true);
    };

    const typeLabels: Record<string, string> = {
        credit_card: 'Credit Card',
        personal_loan: 'Personal Loan',
        mortgage: 'Mortgage',
        car_loan: 'Car Loan',
        student_loan: 'Student Loan',
        other: 'Other Liability',
    };

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        name: '',
        type: 'credit_card',
        contact_id: '',
        lender_name: '',
        total_amount: '',
        current_balance: '',
        interest_rate: '',
        minimum_payment: '',
        next_payment_date: '',
        start_date: '',
        tenure_months: '',
        status: 'active',
        notes: '',
        account_id: '',
    });

    const openCreateModal = () => {
        reset();
        clearErrors();
        setEditingDebt(null);
        setIsModalOpen(true);
    };

    const openEditModal = (debt: Debt) => {
        setEditingDebt(debt);
        setData({
            name: debt.name,
            type: debt.type || 'credit_card',
            contact_id: (debt as any).contact_id || '',
            lender_name: debt.lender_name || '',
            total_amount: debt.total_amount.toString(),
            current_balance: debt.current_balance ? debt.current_balance.toString() : debt.total_amount.toString(),
            interest_rate: debt.interest_rate !== null ? debt.interest_rate.toString() : '',
            minimum_payment: debt.minimum_payment !== null ? debt.minimum_payment.toString() : '',
            next_payment_date: debt.next_payment_date ? debt.next_payment_date.split('T')[0] : '',
            start_date: debt.start_date ? debt.start_date.split('T')[0] : '',
            tenure_months: debt.tenure_months !== null ? debt.tenure_months.toString() : '',
            status: debt.status || 'active',
            notes: debt.notes || '',
            account_id: debt.linked_account_id ? debt.linked_account_id.toString() : '',
        });
        clearErrors();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingDebt(null);
        reset();
    };

    const openPaymentModal = (debt: Debt) => {
        setPaymentDebt(debt);
        const defaultAccount = debt.linked_account_id || (accounts.length > 0 ? accounts[0].id : '');
        paymentForm.setData({
            amount: debt.minimum_payment ? debt.minimum_payment.toString() : '',
            account_id: defaultAccount,
        });
        paymentForm.clearErrors();
        setIsPaymentModalOpen(true);
    };

    const closePaymentModal = () => {
        setIsPaymentModalOpen(false);
        setPaymentDebt(null);
        paymentForm.reset();
    };

    const [confirmAction, setConfirmAction] = useState<{
        title: string;
        message: string;
        confirmLabel: string;
        tone: 'danger' | 'primary';
        onConfirm: () => void;
    } | null>(null);

    const handlePaymentSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!paymentDebt) return;

        const enteredAmount = parseFloat(paymentForm.data.amount) || 0;
        const currentBal = parseFloat(paymentDebt.current_balance as any) || 0;

        const executePayment = () => {
            paymentForm.post(route('debts.payment', paymentDebt.id), {
                onSuccess: () => closePaymentModal(),
            });
        };

        if (enteredAmount > currentBal && currentBal > 0) {
            setConfirmAction({
                title: 'Pay Off Loan Completely?',
                message: `Your payment of ${format(enteredAmount)} exceeds the current balance of ${format(currentBal)}. This loan will be marked as fully paid off.`,
                confirmLabel: 'Confirm Payment',
                tone: 'primary',
                onConfirm: executePayment,
            });
            return;
        }

        executePayment();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingDebt) {
            // current_balance + account_id are create-only / ledger-owned: never send on update
            const { current_balance: _cb, account_id: _aid, ...editPayload } = data as any;
            router.put(route('debts.update', editingDebt.id), editPayload, {
                onSuccess: () => closeModal(),
            });
        } else {
            post(route('debts.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const handleDeleteDebt = (debt: Debt) => {
        setConfirmAction({
            title: 'Delete Loan',
            message: `Are you sure you want to delete "${debt.name}"?`,
            confirmLabel: 'Delete Loan',
            tone: 'danger',
            onConfirm: () => destroy(route('debts.destroy', debt.id)),
        });
    };

    const tabCounts = useMemo(() => {
        const counts = { all: debts.length, active: 0, paid_off: 0, credit_card: 0, loan: 0 };
        debts.forEach(d => {
            if (d.status === 'active') counts.active++;
            if (d.status === 'paid_off') counts.paid_off++;
            if (d.type === 'credit_card') counts.credit_card++;
            if ((d.type ?? '').includes('loan') || d.type === 'mortgage') counts.loan++;
        });
        return counts;
    }, [debts]);

    const filteredDebts = useMemo(() => {
        return debts.filter((d) => {
            const matchesSearch =
                d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (d.lender_name && d.lender_name.toLowerCase().includes(searchQuery.toLowerCase()));
            
            let matchesTab = true;
            if (selectedTab === 'active') matchesTab = d.status === 'active';
            else if (selectedTab === 'paid_off') matchesTab = d.status === 'paid_off';
            else if (selectedTab === 'credit_card') matchesTab = d.type === 'credit_card';
            else if (selectedTab === 'loan') matchesTab = (d.type ?? '').includes('loan') || d.type === 'mortgage';

            return matchesSearch && matchesTab;
        });
    }, [debts, searchQuery, selectedTab]);

    // DataView Table Columns
    const columns: Column<Debt>[] = [
        {
            key: 'name',
            header: 'Liability Name & Lender',
            render: (debt) => (
                <div>
                    <div className="flex items-center gap-2">
                        <h4 className="font-serif font-bold text-slate-900 text-sm">{debt.name}</h4>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-300 bg-background text-slate-700 uppercase">
                            {typeLabels[debt.type] || debt.type}
                        </span>
                    </div>
                    <p className="text-xs font-sans text-slate-500">{debt.lender_name || 'Individual / Institution'}</p>
                </div>
            )
        },
        {
            key: 'balance',
            header: 'Current Balance',
            render: (debt) => (
                <div className="space-y-1 font-mono text-xs">
                    <span className="font-bold text-slate-900 tabular-nums block">
                        {format(debt.current_balance)}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                        OF {format(debt.total_amount)}
                    </span>
                </div>
            )
        },
        {
            key: 'payoff_progress',
            header: 'Payoff Progress',
            render: (debt) => {
                const progress = Math.min(100, Math.round(debt.payoff_percentage || 0));
                return (
                    <div className="w-32 space-y-1 font-mono text-xs">
                        <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-900">{progress}%</span>
                            <span className="text-slate-500">PAID</span>
                        </div>
                        <ProgressBar
                            value={progress}
                            variant={debt.status === 'paid_off' ? 'success' : 'default'}
                            ariaLabel={`${debt.name} payoff progress`}
                            size="sm"
                        />
                    </div>
                );
            }
        },
        {
            key: 'apr',
            header: 'APR % & Min Payment',
            render: (debt) => (
                <div className="space-y-0.5 font-mono text-xs">
                    <span className="font-bold text-rose-800 block">
                        {debt.interest_rate ? `${debt.interest_rate}% APR` : '0% Interest'}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                        MIN: {debt.minimum_payment ? format(debt.minimum_payment) : 'N/A'}
                    </span>
                </div>
            )
        },
        {
            key: 'status',
            header: 'Status',
            render: (debt) => (
                <StatusPill
                    variant={
                        debt.status === 'paid_off' ? 'success' :
                        debt.status === 'paused' ? 'warning' : 'neutral'
                    }
                >
                    {debt.status === 'paid_off' ? 'PAID OFF' : debt.status}
                </StatusPill>
            )
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (debt) => (
                <div className="flex items-center justify-end gap-1.5">
                    {debt.status === 'active' && debt.current_balance > 0 && (
                        <button
                            onClick={() => openPaymentModal(debt)}
                            className="px-2 py-1 bg-slate-900 text-white font-mono text-[10px] font-bold uppercase hover:bg-slate-800 transition-colors cursor-pointer"
                            aria-label={`Pay down ${debt.name}`}
                        >
                            + Pay Down
                        </button>
                    )}
                    <button
                        onClick={() => openHistoryModal(debt)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Payment History Audit"
                        aria-label={`Payment history for ${debt.name}`}
                    >
                        <Clock className="h-3.5 w-3.5" />
                    </button>
                    <button
                        onClick={() => openEditModal(debt)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Edit Liability"
                        aria-label={`Edit ${debt.name}`}
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                        onClick={() => handleDeleteDebt(debt)}
                        className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                        title="Delete Liability"
                        aria-label={`Delete ${debt.name}`}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            )
        }
    ];

    // DataView Card View Renderer
    const renderDebtCard = (debt: Debt) => {
        const progress = Math.min(100, Math.round(debt.payoff_percentage || 0));
        return (
            <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-5 space-y-4 flex flex-col justify-between h-full font-sans">
                <div>
                    <div className="flex items-start justify-between border-b border-slate-200 pb-3 gap-2">
                        <div>
                            <div className="flex items-center gap-2">
                                <h4 className="font-serif font-bold text-slate-900 text-lg">{debt.name}</h4>
                                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 border border-slate-300 bg-background text-slate-700 uppercase">
                                    {typeLabels[debt.type] || debt.type}
                                </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">{debt.lender_name || 'Individual / Institution'}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                onClick={() => openHistoryModal(debt)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                title="Payment History Audit"
                                aria-label={`Payment history for ${debt.name}`}
                            >
                                <Clock className="h-3.5 w-3.5" />
                            </button>
                            <button
                                onClick={() => openEditModal(debt)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                title="Edit Liability"
                                aria-label={`Edit ${debt.name}`}
                            >
                                <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                                onClick={() => handleDeleteDebt(debt)}
                                className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                title="Delete Liability"
                                aria-label={`Delete ${debt.name}`}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>

                    <div className="space-y-3 my-4">
                        <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-slate-500 uppercase">Balance Owed</span>
                            <span className="font-bold text-slate-900 tabular-nums">{format(debt.current_balance)}</span>
                        </div>

                        <ProgressBar
                            value={progress}
                            variant={debt.status === 'paid_off' ? 'success' : 'default'}
                            ariaLabel={`${debt.name} payoff progress`}
                            size="md"
                        />

                        <div className="flex flex-wrap items-center justify-between text-xs font-mono pt-1 gap-1">
                            <span className="text-rose-800 font-bold">{debt.interest_rate ? `${debt.interest_rate}% APR` : '0% Interest'}</span>
                            <span className="text-slate-500">ORIGINAL: <strong className="text-slate-900 tabular-nums">{format(debt.total_amount)}</strong></span>
                        </div>
                    </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
                    <span>MIN PAYMENT: <strong className="text-slate-900">{debt.minimum_payment ? format(debt.minimum_payment) : 'N/A'}</strong></span>

                    {debt.status === 'active' && debt.current_balance > 0 ? (
                        <button
                            onClick={() => openPaymentModal(debt)}
                            className="px-3 py-1 bg-slate-900 text-white font-mono text-xs font-bold uppercase hover:bg-slate-800 transition-colors cursor-pointer"
                            aria-label={`Pay down ${debt.name}`}
                        >
                            + Pay Down
                        </button>
                    ) : (
                        <StatusPill variant="success">
                            PAID OFF
                        </StatusPill>
                    )}
                </div>
            </div>
        );
    };

    return (
        <AppLayout header="Liabilities & Debts">
            <Head title="Liabilities & Debts" />

            <div className="space-y-6 font-sans">
                <LoansSubNav active="debts" />

                {/* Header Title Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Money Borrowed</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Liabilities & Debts</h2>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                        <SecondaryButton onClick={() => setIsSimulatorOpen(true)} className="w-full sm:w-auto justify-center">
                            <Calculator className="h-4 w-4 mr-1" />
                            <span>Simulator</span>
                        </SecondaryButton>
                        <PrimaryButton onClick={openCreateModal} className="w-full sm:w-auto justify-center">
                            <Plus className="h-4 w-4 mr-1" />
                            <span>Add Liability</span>
                        </PrimaryButton>
                    </div>
                </div>

                {isLimitReached && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 font-semibold uppercase tracking-wider text-[10px]">
                                Limit Reached
                            </span>
                            <span className="text-slate-800 font-medium">
                                You have used {activeDebtsCount} of {maxDebts} allowed active loans on your current {subscription?.plan_name || 'Free'} plan.
                            </span>
                        </div>
                        <span className="text-slate-600 text-[11px]">
                            Upgrade to Pro for unlimited loans.
                        </span>
                    </div>
                )}

                {/* Top Summary 4-KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Total Borrowed</span>
                        <p className="text-xl sm:text-3xl font-bold text-rose-700 tabular-nums truncate">
                            {format(summary?.total_liabilities || 0)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Principal Paid</span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {format(summary?.total_paid_principal || 0)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Monthly Minimums</span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {format(summary?.monthly_minimums || 0)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Weighted APR</span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {summary?.weighted_apr || 0}%
                        </p>
                    </div>
                </div>

                {/* Status & Type Filter Tabs Bar */}
                <div className="border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs scrollbar-none flex-nowrap">
                        {[
                            { key: 'all', label: `All (${tabCounts.all})` },
                            { key: 'active', label: `Active (${tabCounts.active})` },
                            { key: 'paid_off', label: `Paid Off (${tabCounts.paid_off})` },
                            { key: 'credit_card', label: `Credit Cards (${tabCounts.credit_card})` },
                            { key: 'loan', label: `Loans (${tabCounts.loan})` },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                onClick={() => setSelectedTab(tab.key)}
                                aria-pressed={selectedTab === tab.key}
                                className={`px-3 py-1.5 font-bold uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    selectedTab === tab.key
                                        ? 'border-slate-900 bg-slate-900 text-white'
                                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* DataView Reusable Table Component (defaultView="list") */}
                <DataView<Debt>
                    data={filteredDebts}
                    columns={columns}
                    cardRenderer={renderDebtCard}
                    keyExtractor={(debt) => debt.id}
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search liability or lender name..."
                    emptyMessage="No records found matching your criteria."
                    defaultView="list"
                />

                {/* Quick Payment Modal */}
                <Modal show={isPaymentModalOpen} onClose={closePaymentModal} maxWidth="md">
                    <form onSubmit={handlePaymentSubmit} className="p-6 space-y-5 bg-white font-sans">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                            <div>
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">DEBT REDUCTION</span>
                                <h3 className="font-serif text-xl font-bold text-slate-900">Record Payment</h3>
                            </div>
                            <button
                                type="button"
                                onClick={closePaymentModal}
                                aria-label="Close payment modal"
                                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {paymentDebt && (
                            <div className="border border-slate-200 bg-background p-3 space-y-1 font-mono text-xs">
                                <p className="font-bold text-slate-900">{paymentDebt.name}</p>
                                <div className="flex items-center justify-between text-slate-500 text-[11px]">
                                    <span>Balance: {format(paymentDebt.current_balance)}</span>
                                    <span>Min Payment: {paymentDebt.minimum_payment ? format(paymentDebt.minimum_payment) : 'N/A'}</span>
                                </div>
                            </div>
                        )}

                        <div>
                            <InputLabel htmlFor="payment_amount" value={`Payment Amount (${currency})`} />
                            <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                <span className="text-sm font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                <input
                                    id="payment_amount"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    className="w-full bg-transparent text-xs font-mono font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 placeholder:font-normal border-none outline-none focus:ring-0 p-0"
                                    value={paymentForm.data.amount}
                                    onChange={(e) => paymentForm.setData('amount', e.target.value)}
                                    placeholder="0.00"
                                    required
                                    autoFocus
                                />
                            </div>
                            <InputError message={paymentForm.errors.amount} className="mt-1.5" />
                        </div>

                        <div>
                            <InputLabel htmlFor="payment_account_id" value="Pay From Account" />
                            <select
                                id="payment_account_id"
                                required
                                disabled={accounts.length === 0}
                                className="form-select disabled:bg-slate-100 disabled:cursor-not-allowed"
                                value={paymentForm.data.account_id}
                                onChange={(e) => paymentForm.setData('account_id', e.target.value)}
                            >
                                <option value="" disabled>Select account</option>
                                {accounts.map((acc: any) => (
                                    <option key={acc.id} value={acc.id}>
                                        {acc.name} ({format(acc.balance)})
                                    </option>
                                ))}
                            </select>
                            {accounts.length === 0 ? (
                                <p className="mt-1 text-[11px] text-amber-700 font-sans">
                                    No active accounts found. Please <Link href={route('accounts.index')} className="underline font-bold">create an account</Link> first to record payments.
                                </p>
                            ) : (
                                <InputError message={paymentForm.errors.account_id} className="mt-1.5" />
                            )}
                        </div>

                        {paymentDebt && parseFloat(paymentForm.data.amount || '0') > paymentDebt.current_balance && paymentDebt.current_balance > 0 && (
                            <div className="border border-amber-600 bg-amber-50 p-3 text-xs font-mono text-amber-900 flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                                <div>
                                    <strong className="block uppercase font-bold text-[11px]">Overpayment Alert</strong>
                                    <span>Payment of {format(parseFloat(paymentForm.data.amount || '0'))} exceeds remaining balance ({format(paymentDebt.current_balance)}). Liability will be marked as fully PAID OFF.</span>
                                </div>
                            </div>
                        )}

                        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2 font-mono text-xs">
                            <SecondaryButton
                                type="button"
                                onClick={closePaymentModal}
                            >
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton
                                type="submit"
                                disabled={paymentForm.processing || accounts.length === 0}
                            >
                                Submit Payment
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Create / Edit Liability Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="3xl">
                    <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">LIABILITY SPECIFICATION</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">
                                    {editingDebt ? 'Edit Liability Record' : 'Add New Liability'}
                                </h2>
                            </div>
                            <button
                                type="button"
                                onClick={closeModal}
                                aria-label="Close modal"
                                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div className="md:col-span-2">
                                <InputLabel htmlFor="name" value="Liability / Card Name" />
                                <TextInput
                                    id="name"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Visa Platinum Card, Home Mortgage"
                                    required
                                />
                                <InputError message={errors.name} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="type" value="Liability Type" />
                                <select
                                    id="type"
                                    className="form-select"
                                    value={data.type}
                                    onChange={(e) => setData('type', e.target.value as any)}
                                >
                                    <option value="credit_card">Credit Card</option>
                                    <option value="personal_loan">Personal Loan</option>
                                    <option value="mortgage">Mortgage</option>
                                    <option value="car_loan">Car Loan</option>
                                    <option value="student_loan">Student Loan</option>
                                    <option value="other">Other Liability</option>
                                </select>
                                <InputError message={errors.type} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="lender_name" value="Lender / Person Name" />
                                {contacts.length > 0 && (
                                    <select
                                        className="form-select mt-1 mb-2"
                                        value={data.contact_id}
                                        onChange={(e) => {
                                            const cid = e.target.value;
                                            const found = contacts.find((c) => c.id === cid);
                                            setData((prev) => ({
                                                ...prev,
                                                contact_id: cid,
                                                lender_name: found ? found.name : prev.lender_name,
                                            }));
                                        }}
                                    >
                                        <option value="">-- Pick from Contacts or type below --</option>
                                        {contacts.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.name}{c.relationship ? ` (${c.relationship})` : ''}
                                            </option>
                                        ))}
                                    </select>
                                )}
                                <TextInput
                                    id="lender_name"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.lender_name}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setData((prev) => {
                                            const selected = contacts.find((c) => c.id === prev.contact_id);
                                            const keepContact = selected && selected.name === val;
                                            return {
                                                ...prev,
                                                lender_name: val,
                                                contact_id: keepContact ? prev.contact_id : '',
                                            };
                                        });
                                    }}
                                    placeholder="e.g. City Bank, Friend Rahim"
                                />
                                <InputError message={errors.lender_name} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="total_amount" value={`Original Principal / Credit Limit (${currency})`} />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                    <span className="text-sm font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                    <input
                                        id="total_amount"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-xs font-mono font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 placeholder:font-normal border-none outline-none focus:ring-0 p-0"
                                        value={data.total_amount}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            setData((prev) => ({
                                                ...prev,
                                                total_amount: val,
                                                current_balance: (!editingDebt || prev.current_balance === prev.total_amount || !prev.current_balance) ? val : prev.current_balance,
                                            }));
                                        }}
                                        placeholder="0.00"
                                        required
                                    />
                                </div>
                                <InputError message={errors.total_amount} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="current_balance" value={`Current Balance Owed (${currency})`} />
                                <div className={`flex items-center border border-slate-300 ${editingDebt ? 'bg-slate-100 opacity-80 cursor-not-allowed' : 'bg-background'} px-3.5 py-2 mt-1`}>
                                    <span className="text-sm font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                    <input
                                        id="current_balance"
                                        type="number"
                                        step="0.01"
                                        disabled={!!editingDebt}
                                        className={`w-full bg-transparent text-xs font-mono font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 placeholder:font-normal border-none outline-none focus:ring-0 p-0 ${editingDebt ? 'cursor-not-allowed text-slate-500' : ''}`}
                                        value={data.current_balance}
                                        onChange={(e) => setData('current_balance', e.target.value)}
                                        placeholder="0.00"
                                    />
                                </div>
                                {editingDebt ? (
                                    <p className="mt-1 text-[11px] text-slate-500 font-sans">
                                        Use the "Record Payment" button to reduce or settle this liability balance.
                                    </p>
                                ) : (
                                    <InputError message={errors.current_balance} className="mt-1.5" />
                                )}
                            </div>

                            <div>
                                <InputLabel htmlFor="interest_rate" value="Annual Interest Rate (APR %)" />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                    <input
                                        id="interest_rate"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-xs font-mono font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 placeholder:font-normal border-none outline-none focus:ring-0 p-0"
                                        value={data.interest_rate}
                                        onChange={(e) => setData('interest_rate', e.target.value)}
                                        placeholder="0.00"
                                    />
                                    <span className="text-xs font-mono font-bold text-slate-500 ml-2">%</span>
                                </div>
                                <InputError message={errors.interest_rate} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="minimum_payment" value={`Minimum Monthly Payment (${currency})`} />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                    <span className="text-sm font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                    <input
                                        id="minimum_payment"
                                        type="number"
                                        step="0.01"
                                        className="w-full bg-transparent text-xs font-mono font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 placeholder:font-normal border-none outline-none focus:ring-0 p-0"
                                        value={data.minimum_payment}
                                        onChange={(e) => setData('minimum_payment', e.target.value)}
                                        placeholder="0.00"
                                    />
                                </div>
                                <InputError message={errors.minimum_payment} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="next_payment_date" value="Next Payment Date (Optional)" />
                                <DatePicker
                                    value={data.next_payment_date}
                                    onChange={(val) => setData('next_payment_date', val)}
                                    placeholder="Select next due date"
                                    className="w-full mt-1"
                                />
                                <InputError message={errors.next_payment_date} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="status" value="Status" />
                                <select
                                    id="status"
                                    className="form-select"
                                    value={data.status}
                                    onChange={(e) => setData('status', e.target.value as any)}
                                >
                                    <option value="active">Active Liability</option>
                                    <option value="paid_off">Paid Off</option>
                                    <option value="paused">Paused</option>
                                </select>
                                <InputError message={errors.status} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="start_date" value="Loan Start Date (Optional)" />
                                <DatePicker
                                    value={data.start_date}
                                    onChange={(val) => setData('start_date', val)}
                                    placeholder="Select start date"
                                    className="w-full mt-1"
                                />
                                <InputError message={errors.start_date} className="mt-1.5" />
                            </div>

                            <div>
                                <InputLabel htmlFor="tenure_months" value="Tenure (months, Optional)" />
                                <TextInput
                                    id="tenure_months"
                                    type="number"
                                    min="1"
                                    max="360"
                                    className="w-full mt-1"
                                    value={data.tenure_months}
                                    onChange={(e) => setData('tenure_months', e.target.value)}
                                    placeholder="e.g. 24"
                                />
                                <InputError message={errors.tenure_months} className="mt-1.5" />
                            </div>

                            <div className="col-span-2">
                                <InputLabel htmlFor="notes" value="Notes / Terms (Optional)" />
                                <TextInput
                                    id="notes"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    placeholder="Terms, account reference, or notes..."
                                />
                                <InputError message={errors.notes} className="mt-1.5" />
                            </div>

                            {/* Credit Loan To Account — only when creating */}
                            {!editingDebt && (
                            <div className="col-span-2">
                                <InputLabel htmlFor="account_id" value="Deposit Loan Amount To Account" />
                                <select
                                    id="account_id"
                                    className="form-select"
                                    value={data.account_id}
                                    onChange={(e) => setData('account_id', e.target.value)}
                                >
                                    <option value="">Do Not Credit Any Account</option>
                                    {accounts.map((acc: any) => (
                                        <option key={acc.id} value={acc.id}>
                                            {acc.name} ({format(acc.balance)})
                                        </option>
                                    ))}
                                </select>
                                <InputError message={errors.account_id} className="mt-1.5" />
                            </div>
                            )}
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
                                {editingDebt ? 'Save Changes' : 'Create Liability'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Payment History Modal */}
                <Modal show={isHistoryModalOpen} onClose={() => setIsHistoryModalOpen(false)} maxWidth="2xl">
                    <div className="p-6 font-sans space-y-5">
                        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                            <div>
                                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">PAYMENT AUDIT TRAIL</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">{historyDebt?.name} — Payment History</h3>
                                <p className="text-xs text-slate-500 font-mono mt-0.5">
                                    Lender: {historyDebt?.lender_name || 'Individual / Institution'} • Original Principal: {format(historyDebt?.total_amount || 0)}
                                </p>
                            </div>
                            <button
                                onClick={() => setIsHistoryModalOpen(false)}
                                aria-label="Close audit trail modal"
                                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {historyDebt && historyDebt.payments && historyDebt.payments.length > 0 ? (
                            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                                {historyDebt.payments.map((pmt: any) => {
                                    const isIncome = pmt.type === 'income';
                                    return (
                                        <div key={pmt.id} className="border border-slate-200 bg-background p-3.5 flex items-center justify-between font-mono text-xs">
                                            <div className="space-y-1">
                                                <span className="font-bold text-slate-900 block font-sans text-sm">{pmt.description}</span>
                                                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                                                    <span className="flex items-center gap-1">
                                                        <Calendar className="h-3 w-3 text-slate-400 shrink-0" />
                                                        {new Date(pmt.transaction_date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                                                    </span>
                                                    {pmt.account && (
                                                        <span className="flex items-center gap-1">
                                                            <span className="text-slate-300">•</span>
                                                            <Landmark className="h-3 w-3 text-slate-400 shrink-0" />
                                                            {pmt.account.name}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="text-right space-y-0.5">
                                                <span className={`font-bold tabular-nums text-sm block ${isIncome ? 'text-emerald-800' : 'text-rose-800'}`}>
                                                    {isIncome ? '+' : '-'}{format(pmt.amount)}
                                                </span>
                                                <span className={`text-[9px] font-bold uppercase px-1.5 py-0.5 border inline-block ${
                                                    isIncome
                                                        ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                                                        : 'border-slate-300 bg-slate-100 text-slate-700'
                                                }`}>
                                                    {isIncome ? 'LOAN RECEIVED' : 'PAYMENT'}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="py-8 text-center text-xs font-mono text-slate-500 border border-dashed border-slate-300 bg-background">
                                No payment activity logged for this liability yet.
                            </div>
                        )}

                        <div className="pt-3 border-t border-slate-200 flex justify-end">
                            <SecondaryButton
                                type="button"
                                onClick={() => setIsHistoryModalOpen(false)}
                            >
                                Close Audit Trail
                            </SecondaryButton>
                        </div>
                    </div>
                </Modal>

                <PayoffSimulator
                    isOpen={isSimulatorOpen}
                    onClose={() => setIsSimulatorOpen(false)}
                    debts={debts}
                />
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
