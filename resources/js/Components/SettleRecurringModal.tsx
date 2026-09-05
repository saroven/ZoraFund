import React, { useEffect } from 'react';
import { useForm } from '@inertiajs/react';
import { X, Calendar, Check, ArrowUpRight, ArrowDownLeft, RefreshCw } from 'lucide-react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import InputError from '@/Components/InputError';
import Checkbox from '@/Components/Checkbox';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import DatePicker from '@/Components/DatePicker';
import { formatCurrency, formatDisplayDate, formatISODate } from '@/lib/formatters';

export interface SettleRecurringItem {
    id: string;
    name: string;
    type: 'expense' | 'income' | 'transfer';
    amount: number;
    frequency: string;
    next_due_date: string;
    account_id?: string | null;
    to_account_id?: string | null;
    category?: { id: string; name: string; color?: string | null } | null;
}

export interface SettleAccountOption {
    id: string;
    name: string;
    type: string;
}

interface SettleRecurringModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: SettleRecurringItem | null;
    accounts: SettleAccountOption[];
    onSuccess?: () => void;
}

export default function SettleRecurringModal({
    isOpen,
    onClose,
    item,
    accounts = [],
    onSuccess,
}: SettleRecurringModalProps) {
    const form = useForm({
        settle_date: formatISODate(new Date()),
        account_id: '',
        to_account_id: '',
        record_transaction: true,
    });

    useEffect(() => {
        if (isOpen && item) {
            const defaultSource = item.account_id || (accounts.length > 0 ? accounts[0].id : '');
            const defaultDest =
                item.to_account_id ||
                (accounts.length > 1
                    ? accounts.find((a) => a.id !== defaultSource)?.id || ''
                    : '');

            form.setData({
                settle_date: formatISODate(item.next_due_date) || formatISODate(new Date()),
                account_id: defaultSource,
                to_account_id: defaultDest,
                record_transaction: accounts.length > 0,
            });
            form.clearErrors();
        }
    }, [isOpen, item]);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!item) return;

        form.post(route('recurring.settle', item.id), {
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                if (onSuccess) onSuccess();
            },
        });
    };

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

    const isIncome = item?.type === 'income';
    const isTransfer = item?.type === 'transfer';
    const IconComponent = item ? getTypeIcon(item.type) : ArrowUpRight;

    return (
        <Modal show={isOpen} onClose={onClose} maxWidth="md">
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6 bg-white font-mono">
                {/* Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                            SETTLEMENT ENTRY
                        </span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">
                            Settle Commitment
                        </h3>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close modal"
                        className="p-1 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {/* Commitment Summary Card */}
                {item && (
                    <div className="border border-slate-300 bg-slate-50 p-4 space-y-3 font-mono text-xs">
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                                <div className="p-1.5 border border-slate-900 bg-white text-slate-900 shrink-0">
                                    <IconComponent className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                    <p className="font-bold text-slate-900 text-sm truncate">
                                        {item.name}
                                    </p>
                                    <div className="flex items-center gap-1.5 mt-0.5">
                                        <span className="capitalize text-[11px] text-slate-600 font-semibold">
                                            {item.frequency} schedule
                                        </span>
                                        {item.category && (
                                            <span className="text-[10px] border border-slate-300 px-1.5 py-0.2 bg-white text-slate-700">
                                                {item.category.name}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                            <div className="text-right shrink-0">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                    AMOUNT
                                </span>
                                <span
                                    className={`font-bold text-base tabular-nums ${
                                        isIncome ? 'text-emerald-800' : 'text-slate-900'
                                    }`}
                                >
                                    {isIncome ? '+' : '-'}
                                    {formatCurrency(item.amount)}
                                </span>
                            </div>
                        </div>

                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] text-slate-500">
                            <span>Scheduled Due Date:</span>
                            <span className="font-bold text-slate-900">
                                {formatDisplayDate(item.next_due_date)}
                            </span>
                        </div>
                    </div>
                )}

                {/* Form Fields */}
                <div className="space-y-4 text-xs font-mono">
                    <div>
                        <InputLabel value="Settlement Date" />
                        <DatePicker
                            value={form.data.settle_date}
                            onChange={(val) => form.setData('settle_date', val)}
                            placeholder="Select Settlement Date"
                            className="w-full mt-1"
                            align="auto"
                        />
                        <InputError message={form.errors.settle_date} className="mt-1.5" />
                    </div>

                    <div>
                        <InputLabel
                            htmlFor="settle_account_id"
                            value={
                                isIncome
                                    ? 'Deposit To Account'
                                    : isTransfer
                                    ? 'From Account (Source)'
                                    : 'Payment Source Account'
                            }
                        />
                        <select
                            id="settle_account_id"
                            className="w-full mt-1 border border-slate-300 bg-white px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                            value={form.data.account_id}
                            onChange={(e) => form.setData('account_id', e.target.value)}
                            required={form.data.record_transaction}
                        >
                            <option value="">Select Account</option>
                            {accounts.map((acc) => (
                                <option key={acc.id} value={acc.id}>
                                    {acc.name} ({acc.type})
                                </option>
                            ))}
                        </select>
                        <InputError message={form.errors.account_id} className="mt-1.5" />
                    </div>

                    {isTransfer && (
                        <div>
                            <InputLabel htmlFor="settle_to_account_id" value="To Account (Destination)" />
                            <select
                                id="settle_to_account_id"
                                className="w-full mt-1 border border-slate-300 bg-white px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none cursor-pointer"
                                value={form.data.to_account_id}
                                onChange={(e) => form.setData('to_account_id', e.target.value)}
                                required={form.data.record_transaction}
                            >
                                <option value="">Select Destination Account</option>
                                {accounts
                                    .filter((acc) => acc.id !== form.data.account_id)
                                    .map((acc) => (
                                        <option key={acc.id} value={acc.id}>
                                            {acc.name} ({acc.type})
                                        </option>
                                    ))}
                            </select>
                            <InputError message={form.errors.to_account_id} className="mt-1.5" />
                        </div>
                    )}

                    <div className="pt-2">
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="settle_record_transaction"
                                checked={form.data.record_transaction}
                                onChange={(e) =>
                                    form.setData('record_transaction', e.target.checked)
                                }
                            />
                            <label
                                htmlFor="settle_record_transaction"
                                className="text-slate-800 text-xs font-mono font-bold cursor-pointer select-none"
                            >
                                Post transaction in ledger & adjust account balance
                            </label>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono pl-6 mt-0.5">
                            Automatically updates balances and records this execution in your financial transaction history.
                        </p>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200 font-mono text-xs">
                    <SecondaryButton type="button" onClick={onClose} className="cursor-pointer">
                        Cancel
                    </SecondaryButton>
                    <PrimaryButton
                        type="submit"
                        disabled={form.processing}
                        className="cursor-pointer"
                    >
                        {form.processing ? 'Processing...' : 'Confirm & Settle'}
                    </PrimaryButton>
                </div>
            </form>
        </Modal>
    );
}