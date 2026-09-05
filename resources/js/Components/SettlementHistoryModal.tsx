import React, { useState, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import { X, Clock, ExternalLink, Check, ArrowUpRight, ArrowDownLeft, RefreshCw, AlertCircle } from 'lucide-react';
import Modal from '@/Components/Modal';
import SecondaryButton from '@/Components/SecondaryButton';
import PrimaryButton from '@/Components/PrimaryButton';
import { formatCurrency, formatDisplayDate } from '@/lib/formatters';

export interface SettlementTransaction {
    id: string;
    type: 'credit' | 'debit' | 'transfer';
    amount: number | string;
    description: string | null;
    transaction_date: string;
    reference: string | null;
    account?: { id: string; name: string; type: string } | null;
    to_account?: { id: string; name: string; type: string } | null;
    category?: { id: string; name: string; color: string | null } | null;
}

export interface SettlementSchedule {
    id: string;
    name: string;
    type: 'expense' | 'income' | 'transfer';
    amount: number | string;
    frequency: string;
    cycles_completed: number;
    total_cycles: number | null;
    last_paid_date: string | null;
    next_due_date: string | null;
    status: string;
}

interface SettlementHistoryResponse {
    schedule: SettlementSchedule;
    transactions: SettlementTransaction[];
}

interface SettlementHistoryModalProps {
    isOpen: boolean;
    onClose: () => void;
    schedule: {
        id: string;
        name: string;
        type: 'expense' | 'income' | 'transfer';
        amount: number | string;
        frequency: string;
        cycles_completed: number;
        total_cycles: number | null;
        last_paid_date: string | null;
        next_due_date: string | null;
        status: string;
        [key: string]: any;
    } | null;
    onSettleRequested?: (schedule: any) => void;
}

export default function SettlementHistoryModal({
    isOpen,
    onClose,
    schedule,
    onSettleRequested,
}: SettlementHistoryModalProps) {
    const [loading, setLoading] = useState(false);
    const [historyData, setHistoryData] = useState<SettlementHistoryResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    const fetchHistory = async () => {
        if (!schedule) return;
        setLoading(true);
        setError(null);
        try {
            const res = await fetch(route('recurring.history', schedule.id), {
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            if (!res.ok) {
                throw new Error('Failed to load settlement history');
            }
            const data: SettlementHistoryResponse = await res.json();
            setHistoryData(data);
        } catch (err: any) {
            setError(err.message || 'Unable to retrieve history.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (isOpen && schedule) {
            fetchHistory();
        } else {
            setHistoryData(null);
            setError(null);
        }
    }, [isOpen, schedule?.id]);

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'income':
                return ArrowDownLeft;
            case 'transfer':
                return RefreshCw;
            default:
                return ArrowUpRight;
        }
    };

    const isIncome = schedule?.type === 'income';
    const IconComponent = schedule ? getTypeIcon(schedule.type) : ArrowUpRight;
    const transactions = historyData?.transactions || [];

    return (
        <Modal show={isOpen} onClose={onClose} maxWidth="2xl">
            <div className="p-6 sm:p-8 space-y-6 bg-white font-mono text-slate-900">
                {/* Header */}
                <div className="flex items-start justify-between pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                            SETTLEMENT AUDIT TRAIL
                        </span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900 mt-0.5">
                            {schedule?.name || 'Recurring Schedule'}
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close audit trail"
                        className="p-1 text-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Schedule Summary Status Bar */}
                {schedule && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border border-slate-300 bg-slate-50 p-3 text-[11px]">
                        <div>
                            <span className="text-slate-500 uppercase tracking-wider block text-[9px] font-bold">
                                FREQUENCY
                            </span>
                            <span className="font-bold uppercase text-slate-900">
                                {schedule.frequency}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase tracking-wider block text-[9px] font-bold">
                                CYCLES COMPLETED
                            </span>
                            <span className="font-bold text-slate-900">
                                {schedule.cycles_completed}
                                {schedule.total_cycles ? ` / ${schedule.total_cycles}` : ''}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase tracking-wider block text-[9px] font-bold">
                                LAST SETTLED
                            </span>
                            <span className="font-bold text-slate-900">
                                {formatDisplayDate(schedule.last_paid_date, 'Never')}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase tracking-wider block text-[9px] font-bold">
                                NEXT DUE
                            </span>
                            <span className="font-bold text-slate-900">
                                {formatDisplayDate(schedule.next_due_date, '—')}
                            </span>
                        </div>
                    </div>
                )}

                {/* Audit Trail Content */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs">
                        <span className="font-bold uppercase tracking-wider text-slate-700">
                            Recorded Ledger Executions ({transactions.length})
                        </span>
                        {schedule && (
                            <Link
                                href={route('transactions.index', {
                                    search: `REC-${schedule.id.substring(0, 8)}`,
                                })}
                                className="text-[11px] text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 hover:underline cursor-pointer"
                            >
                                <span>Search Ledger</span>
                                <ExternalLink className="h-3 w-3" />
                            </Link>
                        )}
                    </div>

                    {loading ? (
                        <div className="p-8 border border-dashed border-slate-300 text-center space-y-3">
                            <div className="inline-block animate-spin">
                                <Clock className="h-6 w-6 text-slate-400" />
                            </div>
                            <p className="text-xs text-slate-500">Loading settlement audit trail...</p>
                        </div>
                    ) : error ? (
                        <div className="p-4 border border-rose-300 bg-rose-50 text-rose-800 text-xs flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <AlertCircle className="h-4 w-4 shrink-0" />
                                <span>{error}</span>
                            </div>
                            <button
                                type="button"
                                onClick={fetchHistory}
                                className="font-bold uppercase underline cursor-pointer"
                            >
                                Retry
                            </button>
                        </div>
                    ) : transactions.length === 0 ? (
                        <div className="p-6 sm:p-8 border border-dashed border-slate-300 text-center space-y-3 bg-slate-50">
                            <Clock className="h-6 w-6 text-slate-400 mx-auto" />
                            {schedule && schedule.cycles_completed > 0 ? (
                                <>
                                    <p className="font-bold text-sm text-slate-900">
                                        Off-Ledger Settlement Recorded
                                    </p>
                                    <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                                        This schedule completed <strong>{schedule.cycles_completed} cycle(s)</strong> (last settled on {formatDisplayDate(schedule.last_paid_date)}), but no linked transaction was posted to your financial ledger account.
                                    </p>
                                    <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                                        Future settlements will automatically record debit/credit transactions with audit references here.
                                    </p>
                                </>
                            ) : (
                                <>
                                    <p className="font-bold text-sm text-slate-900">No settlements recorded yet</p>
                                    <p className="text-xs text-slate-500 max-w-sm mx-auto">
                                        When you settle this schedule and post to the ledger, every transaction with its date, account, and audit reference will appear here.
                                    </p>
                                </>
                            )}
                            {schedule?.status === 'active' && onSettleRequested && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onClose();
                                        onSettleRequested(schedule);
                                    }}
                                    className="mt-3 px-3 py-1.5 text-xs font-mono font-bold uppercase border border-slate-900 bg-white hover:bg-slate-900 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                                >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Settle Next Cycle Now</span>
                                </button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                            {transactions.map((tx) => {
                                const isTxIncome = tx.type === 'credit';
                                const isTxTransfer = tx.type === 'transfer';
                                const TxIcon = getTypeIcon(
                                    isTxIncome ? 'income' : isTxTransfer ? 'transfer' : 'expense'
                                );

                                return (
                                    <div
                                        key={tx.id}
                                        className="border border-slate-200 bg-slate-50 hover:bg-white hover:border-slate-900 p-3.5 flex items-center justify-between text-xs transition-colors"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <div className="p-1.5 border border-slate-300 bg-white text-slate-700 shrink-0">
                                                <TxIcon className="h-3.5 w-3.5" />
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-bold text-slate-900">
                                                        {formatDisplayDate(tx.transaction_date)}
                                                    </span>
                                                    {tx.reference && (
                                                        <span className="text-[10px] font-mono border border-slate-300 px-1 py-0.2 bg-white text-slate-600">
                                                            {tx.reference}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-2 text-slate-500 text-[11px] mt-0.5">
                                                    <span>
                                                        {tx.type === 'transfer'
                                                            ? `${tx.account?.name || 'Account'} → ${tx.to_account?.name || 'Account'}`
                                                            : tx.account?.name || 'Account'}
                                                    </span>
                                                    {tx.category && (
                                                        <>
                                                            <span>•</span>
                                                            <span className="text-slate-700">
                                                                {tx.category.name}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        <div className="text-right shrink-0 flex items-center gap-3">
                                            <div>
                                                <span
                                                    className={`font-bold tabular-nums text-sm block ${
                                                        isTxIncome ? 'text-emerald-800' : 'text-slate-900'
                                                    }`}
                                                >
                                                    {isTxIncome ? '+' : '-'}
                                                    {formatCurrency(tx.amount)}
                                                </span>
                                                <span className="text-[10px] text-slate-400 block uppercase">
                                                    Settled
                                                </span>
                                            </div>
                                            {tx.reference && (
                                                <Link
                                                    href={route('transactions.index', { search: tx.reference })}
                                                    className="p-1 text-slate-400 hover:text-slate-900 transition-colors"
                                                    title="View in Transactions Stream"
                                                    aria-label="View in Transactions Stream"
                                                >
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-xs">
                    <span className="text-slate-500 text-[11px]">
                        Audit trail recorded in ledger.
                    </span>

                    <div className="flex items-center gap-2">
                        <SecondaryButton type="button" onClick={onClose} className="cursor-pointer">
                            Close Audit Trail
                        </SecondaryButton>
                        {schedule?.status === 'active' && onSettleRequested && (
                            <PrimaryButton
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onSettleRequested(schedule);
                                }}
                                className="cursor-pointer"
                            >
                                <Check className="h-3.5 w-3.5 mr-1" />
                                Settle Next Cycle
                            </PrimaryButton>
                        )}
                    </div>
                </div>
            </div>
        </Modal>
    );
}