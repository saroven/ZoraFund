import React, { useState, useEffect, useRef } from 'react';
import { Link } from '@inertiajs/react';
import { X, Calendar, Landmark, ExternalLink, Check, Clock, AlertCircle } from 'lucide-react';
import Modal from '@/Components/Modal';
import SecondaryButton from '@/Components/SecondaryButton';
import PrimaryButton from '@/Components/PrimaryButton';
import { formatDisplayDate } from '@/lib/formatters';
import { useCurrency } from '@/hooks/useCurrency';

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
    const { format } = useCurrency();
    const [loading, setLoading] = useState(false);
    const [historyData, setHistoryData] = useState<SettlementHistoryResponse | null>(null);
    const [error, setError] = useState<string | null>(null);
    const abortControllerRef = useRef<AbortController | null>(null);

    const fetchHistory = async () => {
        if (!schedule) return;
        abortControllerRef.current?.abort();
        const controller = new AbortController();
        abortControllerRef.current = controller;

        setLoading(true);
        setError(null);
        try {
            const res = await fetch(route('recurring.history', schedule.id), {
                signal: controller.signal,
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            if (!res.ok) {
                throw new Error('Failed to load settlement history');
            }
            const data: SettlementHistoryResponse = await res.json();
            if (!controller.signal.aborted) {
                setHistoryData(data);
            }
        } catch (err: any) {
            if (err.name === 'AbortError') return;
            setError(err.message || 'Unable to retrieve history.');
        } finally {
            if (!controller.signal.aborted) {
                setLoading(false);
            }
        }
    };

    useEffect(() => {
        if (isOpen && schedule) {
            fetchHistory();
        } else {
            abortControllerRef.current?.abort();
            setHistoryData(null);
            setError(null);
            setLoading(false);
        }
        return () => {
            abortControllerRef.current?.abort();
        };
    }, [isOpen, schedule?.id]);

    const transactions = historyData?.transactions || [];

    return (
        <Modal show={isOpen} onClose={onClose} maxWidth="2xl">
            <div className="p-4 sm:p-6 font-sans space-y-5">
                {/* Header matching Debts Audit Trail Pattern */}
                <div className="flex items-start justify-between border-b border-slate-200 pb-4 gap-3">
                    <div className="min-w-0 flex-1">
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">
                            SETTLEMENT AUDIT TRAIL
                        </span>
                        <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900 mt-0.5 break-words">
                            {schedule?.name || 'Recurring Schedule'} — Settlement History
                        </h3>
                        <p className="text-xs text-slate-500 font-mono mt-0.5 break-words">
                            <span className="capitalize">{schedule?.frequency}</span> schedule
                            <span className="text-slate-300 mx-1.5">•</span>
                            Expected: {format(schedule?.amount || 0)}
                            <span className="text-slate-300 mx-1.5">•</span>
                            Cycles: {schedule?.cycles_completed ?? 0}
                            {schedule?.total_cycles ? ` / ${schedule.total_cycles}` : ''}
                            {schedule?.last_paid_date && (
                                <>
                                    <span className="text-slate-300 mx-1.5">•</span>
                                    Last: {formatDisplayDate(schedule.last_paid_date)}
                                </>
                            )}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close audit trail modal"
                        className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer shrink-0"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Audit Trail List */}
                {loading ? (
                    <div className="p-8 border border-dashed border-slate-300 text-center space-y-2 bg-background">
                        <Clock className="h-6 w-6 text-slate-400 mx-auto animate-spin" />
                        <p className="text-xs font-mono text-slate-500">Loading settlement history...</p>
                    </div>
                ) : error ? (
                    <div className="p-4 border border-rose-300 bg-rose-50 text-rose-800 text-xs font-mono flex items-center justify-between">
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
                ) : transactions.length > 0 ? (
                    <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                        {transactions.map((tx) => {
                            const isTxIncome = tx.type === 'credit';
                            return (
                                <div
                                    key={tx.id}
                                    className="border border-slate-200 bg-background p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs"
                                >
                                    <div className="space-y-1 min-w-0 flex-1">
                                        <span className="font-bold text-slate-900 block font-sans text-sm truncate">
                                            {tx.description}
                                        </span>
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                                            <span className="flex items-center gap-1 shrink-0">
                                                <Calendar className="h-3 w-3 text-slate-400 shrink-0" />
                                                {formatDisplayDate(tx.transaction_date)}
                                            </span>
                                            {tx.account && (
                                                <span className="flex items-center gap-1 shrink-0">
                                                    <span className="text-slate-300">•</span>
                                                    <Landmark className="h-3 w-3 text-slate-400 shrink-0" />
                                                    <span className="truncate max-w-[160px] sm:max-w-none">
                                                        {tx.type === 'transfer'
                                                            ? `${tx.account.name} → ${tx.to_account?.name || 'Account'}`
                                                            : tx.account.name}
                                                    </span>
                                                </span>
                                            )}
                                            {tx.reference && (
                                                <span className="flex items-center gap-1 shrink-0">
                                                    <span className="text-slate-300">•</span>
                                                    <span className="text-[10px] font-mono border border-slate-300 px-1 py-0.5 bg-white text-slate-600 break-all">
                                                        {tx.reference}
                                                    </span>
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-between sm:justify-end gap-3 sm:text-right shrink-0 border-t sm:border-t-0 border-slate-200/60 pt-2 sm:pt-0">
                                        <div className="text-left sm:text-right">
                                            <span
                                                className={`font-bold tabular-nums text-sm block ${
                                                    isTxIncome ? 'text-emerald-800' : 'text-slate-900'
                                                }`}
                                            >
                                                {isTxIncome ? '+' : '-'}{format(tx.amount)}
                                            </span>
                                            <span
                                                className={`text-[9px] font-bold uppercase px-1.5 py-0.5 border inline-block ${
                                                    isTxIncome
                                                        ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                                                        : 'border-slate-300 bg-slate-100 text-slate-700'
                                                }`}
                                            >
                                                SETTLED
                                            </span>
                                        </div>
                                        {tx.reference && (
                                            <Link
                                                href={route('transactions.index', { search: tx.reference })}
                                                className="p-1.5 text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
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
                ) : (
                    <div className="py-8 text-center text-xs font-mono text-slate-500 border border-dashed border-slate-300 bg-background space-y-2 p-4">
                        <Clock className="h-6 w-6 text-slate-400 mx-auto" />
                        {schedule && schedule.cycles_completed > 0 ? (
                            <>
                                <p className="font-bold text-slate-900 text-sm">Off-Ledger Settlement Recorded</p>
                                <p className="max-w-md mx-auto text-slate-600">
                                    This schedule completed {schedule.cycles_completed} cycle(s) (last on {formatDisplayDate(schedule.last_paid_date)}), but no linked transaction was posted to your ledger at that time.
                                </p>
                            </>
                        ) : (
                            <p>No settlement activity logged for this schedule yet.</p>
                        )}
                        {schedule?.status === 'active' && onSettleRequested && (
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onSettleRequested(schedule);
                                }}
                                className="mt-2 px-3 py-1.5 text-xs font-mono font-bold uppercase border border-slate-900 bg-white hover:bg-slate-900 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                            >
                                <Check className="h-3.5 w-3.5" />
                                <span>Settle Next Cycle Now</span>
                            </button>
                        )}
                    </div>
                )}

                {/* Footer matching Debts Audit Trail Pattern */}
                <div className="pt-3 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 font-mono text-xs">
                    <span className="text-[11px] text-slate-500 text-center sm:text-left">
                        Audit trail recorded in ledger.
                    </span>
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <SecondaryButton
                            type="button"
                            onClick={onClose}
                            className="cursor-pointer justify-center w-full sm:w-auto"
                        >
                            Close Audit Trail
                        </SecondaryButton>
                        {schedule?.status === 'active' && onSettleRequested && (
                            <PrimaryButton
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onSettleRequested(schedule);
                                }}
                                className="cursor-pointer justify-center w-full sm:w-auto"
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