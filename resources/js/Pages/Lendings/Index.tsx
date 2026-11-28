import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    Plus,
    Edit2,
    Trash2,
    X,
    Clock,
    AlertCircle,
    ArrowUpRight,
    ArrowDownLeft,
    Ban,
    Calendar,
    Phone,
} from 'lucide-react';
import { useState, useMemo } from 'react';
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
import ConfirmDialog from '@/Components/ConfirmDialog';
import { MotionSegmentedControl } from '@/Components/Motion/MotionSegmentedControl';
import { useCurrency } from '@/hooks/useCurrency';

interface LendingTransaction {
    id: string;
    type: 'debit' | 'credit';
    amount: number;
    description: string;
    transaction_date: string;
    metadata?: {
        is_lending?: boolean;
        lending_action?: 'disbursement' | 'top_up' | 'repayment' | 'write_off' | 'reversal';
    };
    account?: {
        id: string;
        name: string;
    } | null;
}

interface Lending {
    id: string;
    borrower_name: string;
    borrower_contact: string | null;
    purpose: string | null;
    principal_amount: number;
    outstanding_balance: number;
    lent_on: string;
    due_date: string | null;
    last_repaid_at: string | null;
    last_disbursed_at: string | null;
    status: 'active' | 'settled' | 'written_off';
    include_in_net_worth: boolean;
    linked_account_id: string | null;
    linked_account?: {
        id: string;
        name: string;
    } | null;
    notes: string | null;
    recovered_amount: number;
    recovery_percentage: number;
    is_settled: boolean;
    is_overdue: boolean;
    days_until_due: number | null;
    transactions?: LendingTransaction[];
}

interface Summary {
    total_lendings: number;
    active_lendings: number;
    settled_lendings: number;
    written_off_lendings: number;
    overdue_lendings: number;
    total_outstanding: number;
    total_lent: number;
    total_recovered: number;
}

interface ContactOption {
    id: string;
    name: string;
    phone: string | null;
    relationship: string | null;
}

interface Props {
    lendings: Lending[];
    summary: Summary;
    accounts?: any[];
    contacts?: ContactOption[];
}

export default function Index({ lendings = [], summary, accounts: propAccounts, contacts = [] }: Props) {
    const { currency, symbol, format } = useCurrency();
    const pageProps = usePage().props as any;
    const accounts = propAccounts || pageProps.accounts || [];

    const [searchQuery, setSearchQuery] = useState('');
    const [selectedTab, setSelectedTab] = useState<string>('all');

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingLending, setEditingLending] = useState<Lending | null>(null);

    const { data, setData, post, put, transform, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        contact_id: '',
        borrower_name: '',
        borrower_contact: '',
        purpose: '',
        principal_amount: '',
        lent_on: new Date().toISOString().split('T')[0],
        due_date: '',
        include_in_net_worth: false as boolean,
        notes: '',
        account_id: accounts.length > 0 ? accounts[0].id : '',
    });

    const [isRepaymentModalOpen, setIsRepaymentModalOpen] = useState(false);
    const [repaymentLending, setRepaymentLending] = useState<Lending | null>(null);
    const repaymentForm = useForm({
        amount: '',
        account_id: '',
        date: new Date().toISOString().split('T')[0],
    });

    const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
    const [topUpLending, setTopUpLending] = useState<Lending | null>(null);
    const topUpForm = useForm({
        amount: '',
        account_id: '',
        date: new Date().toISOString().split('T')[0],
        notes: '',
    });

    const [isWriteOffModalOpen, setIsWriteOffModalOpen] = useState(false);
    const [writeOffLending, setWriteOffLending] = useState<Lending | null>(null);
    const writeOffForm = useForm({
        reason: '',
    });

    const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
    const [historyLending, setHistoryLending] = useState<Lending | null>(null);

    const openCreateModal = () => {
        clearErrors();
        setEditingLending(null);
        setData({
            contact_id: '',
            borrower_name: '',
            borrower_contact: '',
            purpose: '',
            principal_amount: '',
            lent_on: new Date().toISOString().split('T')[0],
            due_date: '',
            include_in_net_worth: false,
            notes: '',
            account_id: accounts.length > 0 ? accounts[0].id : '',
        });
        setIsModalOpen(true);
    };

    const openEditModal = (lending: Lending) => {
        setEditingLending(lending);
        setData({
            contact_id: (lending as any).contact_id || '',
            borrower_name: lending.borrower_name,
            borrower_contact: lending.borrower_contact || '',
            purpose: lending.purpose || '',
            principal_amount: lending.principal_amount.toString(),
            lent_on: lending.lent_on ? lending.lent_on.split('T')[0] : '',
            due_date: lending.due_date ? lending.due_date.split('T')[0] : '',
            include_in_net_worth: !!lending.include_in_net_worth,
            notes: lending.notes || '',
            account_id: lending.linked_account_id || '',
        });
        clearErrors();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingLending(null);
        reset();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingLending) {
            transform(({ principal_amount: _pa, account_id: _aid, ...editPayload }) => editPayload);
            put(route('lendings.update', editingLending.id), {
                onSuccess: () => closeModal(),
            });
        } else {
            transform((d) => d);
            post(route('lendings.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const openRepaymentModal = (lending: Lending) => {
        setRepaymentLending(lending);
        const defaultAccount = lending.linked_account_id || (accounts.length > 0 ? accounts[0].id : '');
        repaymentForm.setData({
            amount: lending.outstanding_balance.toString(),
            account_id: defaultAccount,
            date: new Date().toISOString().split('T')[0],
        });
        repaymentForm.clearErrors();
        setIsRepaymentModalOpen(true);
    };

    const closeRepaymentModal = () => {
        setIsRepaymentModalOpen(false);
        setRepaymentLending(null);
        repaymentForm.reset();
    };

    const handleRepaymentSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!repaymentLending) return;

        const entered = parseFloat(repaymentForm.data.amount) || 0;
        const owed = parseFloat(repaymentLending.outstanding_balance as any) || 0;

        const executeRepayment = () => {
            repaymentForm.post(route('lendings.repayment', repaymentLending.id), {
                onSuccess: () => closeRepaymentModal(),
            });
        };

        if (entered > owed && owed > 0) {
            setConfirmAction({
                title: 'Mark Loan as Paid Back?',
                message: `You entered ${format(entered)}, which is more than the ${format(owed)} still owed. This loan will be marked as Fully Paid Back.`,
                confirmLabel: 'Confirm Repayment',
                tone: 'primary',
                onConfirm: executeRepayment,
            });
            return;
        }

        executeRepayment();
    };

    const openTopUpModal = (lending: Lending) => {
        setTopUpLending(lending);
        const defaultAccount = lending.linked_account_id || (accounts.length > 0 ? accounts[0].id : '');
        topUpForm.setData({
            amount: '',
            account_id: defaultAccount,
            date: new Date().toISOString().split('T')[0],
            notes: '',
        });
        topUpForm.clearErrors();
        setIsTopUpModalOpen(true);
    };

    const closeTopUpModal = () => {
        setIsTopUpModalOpen(false);
        setTopUpLending(null);
        topUpForm.reset();
    };

    const handleTopUpSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!topUpLending) return;
        topUpForm.post(route('lendings.top-up', topUpLending.id), {
            onSuccess: () => closeTopUpModal(),
        });
    };

    const openWriteOffModal = (lending: Lending) => {
        setWriteOffLending(lending);
        writeOffForm.setData({ reason: '' });
        writeOffForm.clearErrors();
        setIsWriteOffModalOpen(true);
    };

    const closeWriteOffModal = () => {
        setIsWriteOffModalOpen(false);
        setWriteOffLending(null);
        writeOffForm.reset();
    };

    const handleWriteOffSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!writeOffLending) return;
        writeOffForm.post(route('lendings.write-off', writeOffLending.id), {
            onSuccess: () => closeWriteOffModal(),
        });
    };

    const openHistoryModal = (lending: Lending) => {
        setHistoryLending(lending);
        setIsHistoryModalOpen(true);
    };

    const [confirmAction, setConfirmAction] = useState<{
        title: string;
        message: string;
        confirmLabel: string;
        tone: 'danger' | 'primary';
        onConfirm: () => void;
    } | null>(null);

    const handleDelete = (lending: Lending) => {
        setConfirmAction({
            title: 'Delete Loan Record',
            message: `Delete loan record for "${lending.borrower_name}"?`,
            confirmLabel: 'Delete',
            tone: 'danger',
            onConfirm: () => destroy(route('lendings.destroy', lending.id)),
        });
    };

    const tabCounts = useMemo(() => {
        const counts = { all: lendings.length, active: 0, overdue: 0, settled: 0, written_off: 0 };
        lendings.forEach((l) => {
            if (l.status === 'active') counts.active++;
            if (l.is_overdue) counts.overdue++;
            if (l.status === 'settled') counts.settled++;
            if (l.status === 'written_off') counts.written_off++;
        });
        return counts;
    }, [lendings]);

    const filteredLendings = useMemo(() => {
        return lendings.filter((l) => {
            const q = searchQuery.toLowerCase();
            const matchesSearch =
                l.borrower_name.toLowerCase().includes(q) ||
                (l.purpose && l.purpose.toLowerCase().includes(q)) ||
                (l.borrower_contact && l.borrower_contact.toLowerCase().includes(q));

            let matchesTab = true;
            if (selectedTab === 'active') matchesTab = l.status === 'active';
            else if (selectedTab === 'overdue') matchesTab = l.is_overdue;
            else if (selectedTab === 'settled') matchesTab = l.status === 'settled';
            else if (selectedTab === 'written_off') matchesTab = l.status === 'written_off';

            return matchesSearch && matchesTab;
        });
    }, [lendings, searchQuery, selectedTab]);

    const renderStatusPill = (lending: Lending) => {
        if (lending.status === 'settled') {
            return <StatusPill variant="success">PAID BACK</StatusPill>;
        }
        if (lending.status === 'written_off') {
            return <StatusPill variant="warning">LOST</StatusPill>;
        }
        if (lending.is_overdue) {
            return <StatusPill variant="danger">OVERDUE</StatusPill>;
        }
        return <StatusPill variant="neutral">ACTIVE</StatusPill>;
    };

    const formatActionLabel = (tx: LendingTransaction) => {
        const action = tx.metadata?.lending_action;
        if (action === 'top_up') return 'Gave More';
        if (action === 'repayment') return 'Got Paid Back';
        if (action === 'write_off') return 'Marked as Lost';
        if (action === 'reversal') return 'Reversed';
        return tx.type === 'debit' ? 'Money Given' : 'Got Paid Back';
    };

    const columns: Column<Lending>[] = [
        {
            key: 'borrower',
            header: 'Person & Reason',
            render: (lending) => (
                <div>
                    <h4 className="font-serif font-bold text-slate-900 text-sm">{lending.borrower_name}</h4>
                    <p className="text-xs font-sans text-slate-500">
                        {lending.purpose || 'Personal loan'}
                        {lending.borrower_contact ? ` • ${lending.borrower_contact}` : ''}
                    </p>
                </div>
            ),
        },
        {
            key: 'balance',
            header: 'Still Owed',
            render: (lending) => (
                <div className="space-y-1 font-mono text-xs">
                    <span className="font-bold text-slate-900 tabular-nums block">
                        {format(lending.outstanding_balance)}
                    </span>
                    <span className="text-[11px] text-slate-500 block">
                        OF {format(lending.principal_amount)} LENT
                    </span>
                </div>
            ),
        },
        {
            key: 'progress',
            header: 'Paid Back',
            render: (lending) => {
                const progress = Math.min(100, Math.round(lending.recovery_percentage || 0));
                return (
                    <div className="w-32 space-y-1 font-mono text-xs">
                        <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-slate-900">{progress}%</span>
                            <span className="text-slate-500">PAID BACK</span>
                        </div>
                        <ProgressBar
                            value={progress}
                            variant={lending.status === 'settled' ? 'success' : 'default'}
                            ariaLabel={`${lending.borrower_name} paid back progress`}
                            size="sm"
                        />
                    </div>
                );
            },
        },
        {
            key: 'dates',
            header: 'Dates',
            render: (lending) => (
                <div className="space-y-0.5 font-mono text-xs">
                    <span className="text-slate-700 block">
                        Given: {lending.lent_on ? lending.lent_on.split('T')[0] : '—'}
                    </span>
                    <span className={`text-[11px] block ${lending.is_overdue ? 'text-rose-700 font-bold' : 'text-slate-500'}`}>
                        {lending.due_date ? `Due: ${lending.due_date.split('T')[0]}` : 'No due date'}
                    </span>
                </div>
            ),
        },
        {
            key: 'status',
            header: 'Status',
            render: (lending) => renderStatusPill(lending),
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (lending) => (
                <div className="flex items-center justify-end gap-1.5 flex-wrap">
                    {lending.status === 'active' && lending.outstanding_balance > 0 && (
                        <>
                            <button
                                onClick={() => openRepaymentModal(lending)}
                                className="px-2 py-1 bg-slate-900 text-white font-mono text-[10px] font-bold uppercase hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                + Got Paid Back
                            </button>
                            <button
                                onClick={() => openTopUpModal(lending)}
                                className="px-2 py-1 border border-slate-900 bg-white text-slate-900 font-mono text-[10px] font-bold uppercase hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                + Give More
                            </button>
                        </>
                    )}
                    <button
                        onClick={() => openHistoryModal(lending)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Money History"
                        aria-label={`Money history for ${lending.borrower_name}`}
                    >
                        <Clock className="h-3.5 w-3.5" />
                    </button>
                    <button
                        onClick={() => openEditModal(lending)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                        title="Edit Details"
                        aria-label={`Edit ${lending.borrower_name}`}
                    >
                        <Edit2 className="h-3.5 w-3.5" />
                    </button>
                    {lending.status === 'active' && lending.outstanding_balance > 0 && (
                        <button
                            onClick={() => openWriteOffModal(lending)}
                            className="p-1.5 text-slate-500 hover:text-amber-700 border border-slate-200 hover:border-amber-700 transition-colors cursor-pointer"
                            title="Mark as Lost"
                            aria-label={`Mark ${lending.borrower_name} as lost`}
                        >
                            <Ban className="h-3.5 w-3.5" />
                        </button>
                    )}
                    <button
                        onClick={() => handleDelete(lending)}
                        className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                        title="Delete"
                        aria-label={`Delete ${lending.borrower_name}`}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            ),
        },
    ];

    const renderLendingCard = (lending: Lending) => {
        const progress = Math.min(100, Math.round(lending.recovery_percentage || 0));
        return (
            <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-5 space-y-4 flex flex-col justify-between h-full font-sans">
                <div>
                    <div className="flex items-start justify-between border-b border-slate-200 pb-3 gap-2">
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-serif font-bold text-slate-900 text-lg">{lending.borrower_name}</h4>
                                {renderStatusPill(lending)}
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                                {lending.purpose || 'Personal loan'}
                                {lending.borrower_contact && (
                                    <span className="inline-flex items-center gap-1 ml-2 text-slate-600">
                                        <Phone className="h-3 w-3" /> {lending.borrower_contact}
                                    </span>
                                )}
                            </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <button
                                onClick={() => openHistoryModal(lending)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                title="Money History"
                                aria-label={`Money history for ${lending.borrower_name}`}
                            >
                                <Clock className="h-3.5 w-3.5" />
                            </button>
                            <button
                                onClick={() => openEditModal(lending)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                title="Edit Details"
                                aria-label={`Edit ${lending.borrower_name}`}
                            >
                                <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                                onClick={() => handleDelete(lending)}
                                className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                title="Delete"
                                aria-label={`Delete ${lending.borrower_name}`}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>

                    <div className="space-y-3 my-4">
                        <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-slate-500 uppercase">Still Owed</span>
                            <span className="font-bold text-slate-900 tabular-nums">{format(lending.outstanding_balance)}</span>
                        </div>

                        <ProgressBar
                            value={progress}
                            variant={lending.status === 'settled' ? 'success' : 'default'}
                            ariaLabel={`${lending.borrower_name} paid back progress`}
                            size="md"
                        />

                        <div className="flex flex-wrap items-center justify-between text-xs font-mono pt-1 gap-1">
                            <span className="text-emerald-700 font-bold">GOT BACK: {format(lending.recovered_amount)}</span>
                            <span className="text-slate-500">TOTAL LENT: <strong className="text-slate-900 tabular-nums">{format(lending.principal_amount)}</strong></span>
                        </div>
                    </div>
                </div>

                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-500">
                    <span className={lending.is_overdue ? 'text-rose-700 font-bold' : ''}>
                        {lending.due_date ? `DUE: ${lending.due_date.split('T')[0]}` : 'NO DUE DATE'}
                    </span>

                    {lending.status === 'active' && lending.outstanding_balance > 0 && (
                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={() => openTopUpModal(lending)}
                                className="px-2.5 py-1 border border-slate-900 bg-white text-slate-900 font-mono text-xs font-bold uppercase hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                                + Give More
                            </button>
                            <button
                                onClick={() => openRepaymentModal(lending)}
                                className="px-2.5 py-1 bg-slate-900 text-white font-mono text-xs font-bold uppercase hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                + Got Paid Back
                            </button>
                        </div>
                    )}
                </div>
            </div>
        );
    };

    return (
        <AppLayout header="Money You Lent">
            <Head title="Money You Lent" />

            <div className="space-y-6 font-sans">
                <LoansSubNav active="lendings" />

                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">LOANS GIVEN TO OTHERS</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Money You Lent</h2>
                    </div>
                    <PrimaryButton onClick={openCreateModal} className="w-full sm:w-auto justify-center">
                        <Plus className="h-4 w-4 mr-1" />
                        <span>Lend Money</span>
                    </PrimaryButton>
                </div>

                {/* Top Summary 4-KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Still Owed to You</span>
                        <p className="text-xl sm:text-3xl font-bold text-amber-700 tabular-nums truncate">
                            {format(summary?.total_outstanding || 0)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Got Back So Far</span>
                        <p className="text-xl sm:text-3xl font-bold text-emerald-700 tabular-nums truncate">
                            {format(summary?.total_recovered || 0)}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Active Loans</span>
                        <p className="text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {summary?.active_lendings || 0}
                        </p>
                    </div>

                    <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[11px] font-medium text-slate-500 block truncate">Overdue</span>
                        <p className={`text-xl sm:text-3xl font-bold tabular-nums truncate ${(summary?.overdue_lendings || 0) > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                            {summary?.overdue_lendings || 0}
                        </p>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="border-b border-slate-200 pb-3">
                    <MotionSegmentedControl
                        layoutId="lendings-status-pill"
                        value={selectedTab}
                        onChange={setSelectedTab}
                        options={[
                            { key: 'all', label: `All (${tabCounts.all})` },
                            { key: 'active', label: `Active (${tabCounts.active})` },
                            { key: 'overdue', label: `Overdue (${tabCounts.overdue})` },
                            { key: 'settled', label: `Paid Back (${tabCounts.settled})` },
                            { key: 'written_off', label: `Lost (${tabCounts.written_off})` },
                        ]}
                    />
                </div>

                {/* List / Card DataView */}
                <DataView<Lending>
                    data={filteredLendings}
                    columns={columns}
                    cardRenderer={renderLendingCard}
                    keyExtractor={(l) => l.id}
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search by person name, phone, or reason..."
                    emptyMessage="No loans given yet. Click 'Lend Money' when you lend someone cash."
                    defaultView="list"
                />

                {/* Create / Edit Loan Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                                    {editingLending ? 'UPDATE DETAILS' : 'NEW LOAN GIVEN'}
                                </span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">
                                    {editingLending ? 'Edit Loan Details' : 'Lend Money to Someone'}
                                </h2>
                            </div>
                            <button type="button" onClick={closeModal} aria-label="Close modal" className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {contacts.length > 0 && (
                                <div className="md:col-span-2">
                                    <InputLabel htmlFor="lending_contact_id" value="Pick from Contact Book (Optional)" />
                                    <select
                                        id="lending_contact_id"
                                        className="form-select mt-1"
                                        value={data.contact_id}
                                        onChange={(e) => {
                                            const cid = e.target.value;
                                            const found = contacts.find((c) => c.id === cid);
                                            setData((prev) => ({
                                                ...prev,
                                                contact_id: cid,
                                                borrower_name: found ? found.name : prev.borrower_name,
                                                borrower_contact: found?.phone || prev.borrower_contact,
                                            }));
                                        }}
                                    >
                                        <option value="">-- Type a new person below --</option>
                                        {contacts.map((c) => (
                                            <option key={c.id} value={c.id}>
                                                {c.name}{c.relationship ? ` (${c.relationship})` : ''}{c.phone ? ` — ${c.phone}` : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div>
                                <InputLabel htmlFor="borrower_name" value="Who Borrowed? (Name)" />
                                <TextInput
                                    id="borrower_name"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.borrower_name}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        setData((prev) => {
                                            const selected = contacts.find((c) => c.id === prev.contact_id);
                                            const keepContact = selected && selected.name === val;
                                            return {
                                                ...prev,
                                                borrower_name: val,
                                                contact_id: keepContact ? prev.contact_id : '',
                                            };
                                        });
                                    }}
                                    placeholder="e.g. Rahim, Cousin Karim"
                                    required
                                />
                                <InputError message={errors.borrower_name} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel htmlFor="borrower_contact" value="Phone or Contact (Optional)" />
                                <TextInput
                                    id="borrower_contact"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.borrower_contact}
                                    onChange={(e) => setData('borrower_contact', e.target.value)}
                                    placeholder="e.g. 017xxxxxxxx"
                                />
                                <InputError message={errors.borrower_contact} className="mt-1" />
                            </div>

                            {!editingLending && (
                                <>
                                    <div>
                                        <InputLabel htmlFor="principal_amount" value={`How Much Did You Give? (${currency})`} />
                                        <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                            <span className="text-sm font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                            <input
                                                id="principal_amount"
                                                type="number"
                                                step="0.01"
                                                min="0.01"
                                                className="w-full bg-transparent text-xs font-mono font-semibold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                                value={data.principal_amount}
                                                onChange={(e) => setData('principal_amount', e.target.value)}
                                                placeholder="0.00"
                                                required
                                            />
                                        </div>
                                        <InputError message={errors.principal_amount} className="mt-1" />
                                    </div>

                                    <div>
                                        <InputLabel htmlFor="account_id" value="Give From Which Account?" />
                                        <select
                                            id="account_id"
                                            className="form-select mt-1"
                                            value={data.account_id}
                                            onChange={(e) => setData('account_id', e.target.value)}
                                        >
                                            <option value="">Don't deduct from any account</option>
                                            {accounts.map((acc: any) => (
                                                <option key={acc.id} value={acc.id}>
                                                    {acc.name} ({format(acc.balance)})
                                                </option>
                                            ))}
                                        </select>
                                        <InputError message={errors.account_id} className="mt-1" />
                                    </div>
                                </>
                            )}

                            <div>
                                <InputLabel htmlFor="lent_on" value="Date Given" />
                                <DatePicker
                                    value={data.lent_on}
                                    onChange={(val) => setData('lent_on', val)}
                                    className="w-full mt-1"
                                />
                                <InputError message={errors.lent_on} className="mt-1" />
                            </div>

                            <div>
                                <InputLabel htmlFor="due_date" value="Expected Return Date (Optional)" />
                                <DatePicker
                                    value={data.due_date}
                                    onChange={(val) => setData('due_date', val)}
                                    className="w-full mt-1"
                                />
                                <InputError message={errors.due_date} className="mt-1" />
                            </div>

                            <div className="md:col-span-2">
                                <InputLabel htmlFor="purpose" value="Reason (Optional)" />
                                <TextInput
                                    id="purpose"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.purpose}
                                    onChange={(e) => setData('purpose', e.target.value)}
                                    placeholder="e.g. Medical emergency, House rent, Business help"
                                />
                                <InputError message={errors.purpose} className="mt-1" />
                            </div>

                            <div className="md:col-span-2">
                                <label className="flex items-start gap-2.5 p-3 border border-slate-200 bg-background cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.include_in_net_worth}
                                        onChange={(e) => setData('include_in_net_worth', e.target.checked)}
                                        className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                                    />
                                    <div>
                                        <span className="text-xs font-bold text-slate-900 block">Count this in my total balance</span>
                                        <span className="text-[11px] text-slate-500 block">
                                            Turn this on only if you are sure you will get this money back.
                                        </span>
                                    </div>
                                </label>
                            </div>

                            <div className="md:col-span-2">
                                <InputLabel htmlFor="notes" value="Notes (Optional)" />
                                <textarea
                                    id="notes"
                                    rows={2}
                                    className="w-full mt-1 border border-slate-300 bg-background text-xs p-2.5 focus:border-slate-900 focus:ring-0"
                                    value={data.notes}
                                    onChange={(e) => setData('notes', e.target.value)}
                                    placeholder="Any extra note to remember..."
                                />
                                <InputError message={errors.notes} className="mt-1" />
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
                            <SecondaryButton type="button" onClick={closeModal}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={processing}>
                                {editingLending ? 'Save Changes' : 'Save Loan'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Repayment Modal ("Got Paid Back") */}
                <Modal show={isRepaymentModalOpen} onClose={closeRepaymentModal} maxWidth="md">
                    <form onSubmit={handleRepaymentSubmit} className="p-6 space-y-5 bg-white font-sans">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                            <div>
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">MONEY RETURNED</span>
                                <h3 className="font-serif text-xl font-bold text-slate-900">Got Paid Back</h3>
                            </div>
                            <button type="button" onClick={closeRepaymentModal} aria-label="Close repayment modal" className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {repaymentLending && (
                            <div className="border border-slate-200 bg-background p-3 space-y-1 font-mono text-xs">
                                <p className="font-bold text-slate-900">{repaymentLending.borrower_name}</p>
                                <p className="text-slate-500 text-[11px]">Still Owed: {format(repaymentLending.outstanding_balance)}</p>
                            </div>
                        )}

                        <div>
                            <InputLabel htmlFor="repay_amount" value={`Amount Received (${currency})`} />
                            <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                <span className="text-sm font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                <input
                                    id="repay_amount"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    className="w-full bg-transparent text-xs font-mono font-semibold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                    value={repaymentForm.data.amount}
                                    onChange={(e) => repaymentForm.setData('amount', e.target.value)}
                                    required
                                    autoFocus
                                />
                            </div>
                            <InputError message={repaymentForm.errors.amount} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="repay_account_id" value="Put Money Into Account" />
                            <select
                                id="repay_account_id"
                                required
                                disabled={accounts.length === 0}
                                className="form-select mt-1"
                                value={repaymentForm.data.account_id}
                                onChange={(e) => repaymentForm.setData('account_id', e.target.value)}
                            >
                                <option value="" disabled>Select account</option>
                                {accounts.map((acc: any) => (
                                    <option key={acc.id} value={acc.id}>
                                        {acc.name} ({format(acc.balance)})
                                    </option>
                                ))}
                            </select>
                            {accounts.length === 0 && (
                                <p className="mt-1 text-[11px] text-amber-700">
                                    Please <Link href={route('accounts.index')} className="underline font-bold">create an account</Link> first.
                                </p>
                            )}
                            <InputError message={repaymentForm.errors.account_id} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="repay_date" value="Date Received" />
                            <DatePicker
                                value={repaymentForm.data.date}
                                onChange={(val) => repaymentForm.setData('date', val)}
                                className="w-full mt-1"
                            />
                            <InputError message={repaymentForm.errors.date} className="mt-1" />
                        </div>

                        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                            <SecondaryButton type="button" onClick={closeRepaymentModal}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={repaymentForm.processing || accounts.length === 0}>
                                Save Payment
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Top-Up Modal ("Give More") */}
                <Modal show={isTopUpModalOpen} onClose={closeTopUpModal} maxWidth="md">
                    <form onSubmit={handleTopUpSubmit} className="p-6 space-y-5 bg-white font-sans">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                            <div>
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">ADD TO EXISTING LOAN</span>
                                <h3 className="font-serif text-xl font-bold text-slate-900">Give More Money</h3>
                            </div>
                            <button type="button" onClick={closeTopUpModal} aria-label="Close top-up modal" className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {topUpLending && (
                            <div className="border border-slate-200 bg-background p-3 space-y-1 font-mono text-xs">
                                <p className="font-bold text-slate-900">{topUpLending.borrower_name}</p>
                                <p className="text-slate-500 text-[11px]">Currently Owed: {format(topUpLending.outstanding_balance)}</p>
                            </div>
                        )}

                        <div>
                            <InputLabel htmlFor="topup_amount" value={`Extra Amount Given (${currency})`} />
                            <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                <span className="text-sm font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                <input
                                    id="topup_amount"
                                    type="number"
                                    step="0.01"
                                    min="0.01"
                                    className="w-full bg-transparent text-xs font-mono font-semibold tabular-nums text-slate-900 border-none outline-none focus:ring-0 p-0"
                                    value={topUpForm.data.amount}
                                    onChange={(e) => topUpForm.setData('amount', e.target.value)}
                                    placeholder="0.00"
                                    required
                                    autoFocus
                                />
                            </div>
                            <InputError message={topUpForm.errors.amount} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="topup_account_id" value="Give From Account" />
                            <select
                                id="topup_account_id"
                                required
                                disabled={accounts.length === 0}
                                className="form-select mt-1"
                                value={topUpForm.data.account_id}
                                onChange={(e) => topUpForm.setData('account_id', e.target.value)}
                            >
                                <option value="" disabled>Select account</option>
                                {accounts.map((acc: any) => (
                                    <option key={acc.id} value={acc.id}>
                                        {acc.name} ({format(acc.balance)})
                                    </option>
                                ))}
                            </select>
                            <InputError message={topUpForm.errors.account_id} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="topup_date" value="Date Given" />
                            <DatePicker
                                value={topUpForm.data.date}
                                onChange={(val) => topUpForm.setData('date', val)}
                                className="w-full mt-1"
                            />
                            <InputError message={topUpForm.errors.date} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="topup_notes" value="Note (Optional)" />
                            <TextInput
                                id="topup_notes"
                                type="text"
                                className="w-full mt-1"
                                value={topUpForm.data.notes}
                                onChange={(e) => topUpForm.setData('notes', e.target.value)}
                                placeholder="Why they needed more..."
                            />
                            <InputError message={topUpForm.errors.notes} className="mt-1" />
                        </div>

                        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                            <SecondaryButton type="button" onClick={closeTopUpModal}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={topUpForm.processing || accounts.length === 0}>
                                Add Amount
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* Write-Off Modal ("Mark as Lost") */}
                <Modal show={isWriteOffModalOpen} onClose={closeWriteOffModal} maxWidth="md">
                    <form onSubmit={handleWriteOffSubmit} className="p-6 space-y-5 bg-white font-sans">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                            <div>
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-700 block">CAN'T GET BACK</span>
                                <h3 className="font-serif text-xl font-bold text-slate-900">Mark as Lost</h3>
                            </div>
                            <button type="button" onClick={closeWriteOffModal} aria-label="Close mark as lost modal" className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {writeOffLending && (
                            <div className="border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                                <div>
                                    Use this if <strong>{writeOffLending.borrower_name}</strong> won't pay back the remaining{' '}
                                    <strong>{format(writeOffLending.outstanding_balance)}</strong>. It clears the loan from your active list without changing your account balance.
                                </div>
                            </div>
                        )}

                        <div>
                            <InputLabel htmlFor="writeoff_reason" value="Reason (Optional)" />
                            <TextInput
                                id="writeoff_reason"
                                type="text"
                                className="w-full mt-1"
                                value={writeOffForm.data.reason}
                                onChange={(e) => writeOffForm.setData('reason', e.target.value)}
                                placeholder="e.g. Forgiven, Lost contact"
                            />
                            <InputError message={writeOffForm.errors.reason} className="mt-1" />
                        </div>

                        <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                            <SecondaryButton type="button" onClick={closeWriteOffModal}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={writeOffForm.processing}>
                                Confirm Mark as Lost
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* History Modal ("Money History") */}
                <Modal show={isHistoryModalOpen} onClose={() => setIsHistoryModalOpen(false)} maxWidth="lg">
                    <div className="p-6 space-y-5 bg-white font-sans">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                            <div>
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">TIMELINE</span>
                                <h3 className="font-serif text-xl font-bold text-slate-900">
                                    {historyLending?.borrower_name} — Money History
                                </h3>
                            </div>
                            <button type="button" onClick={() => setIsHistoryModalOpen(false)} aria-label="Close history modal" className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-2 max-h-96 overflow-y-auto">
                            {historyLending?.transactions && historyLending.transactions.length > 0 ? (
                                historyLending.transactions.map((tx) => {
                                    const isDebit = tx.type === 'debit';
                                    return (
                                        <div key={tx.id} className="flex items-center justify-between p-3 border border-slate-200 bg-background text-xs">
                                            <div className="flex items-center gap-3">
                                                <div className={`p-1.5 border ${isDebit ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-emerald-300 bg-emerald-50 text-emerald-800'}`}>
                                                    {isDebit ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownLeft className="h-3.5 w-3.5" />}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-slate-900">{formatActionLabel(tx)}</p>
                                                    <p className="text-[11px] text-slate-500 font-mono">
                                                        {tx.transaction_date ? tx.transaction_date.split('T')[0] : ''}
                                                        {tx.account ? ` • ${tx.account.name}` : ''}
                                                    </p>
                                                </div>
                                            </div>
                                            <span className={`font-mono font-bold tabular-nums ${isDebit ? 'text-slate-900' : 'text-emerald-700'}`}>
                                                {isDebit ? '-' : '+'}{format(tx.amount)}
                                            </span>
                                        </div>
                                    );
                                })
                            ) : (
                                <p className="text-xs text-slate-500 py-6 text-center">No account transactions recorded for this loan.</p>
                            )}
                        </div>

                        <div className="pt-3 border-t border-slate-200 flex justify-end">
                            <SecondaryButton type="button" onClick={() => setIsHistoryModalOpen(false)}>Close</SecondaryButton>
                        </div>
                    </div>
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
