import { ArrowDownLeft, ArrowUpRight, Paperclip, RefreshCw, Repeat } from 'lucide-react';
import { motion } from 'motion/react';
import { MOTION_EASE } from '@/Components/Motion/MotionPrimitives';
import { useCurrency } from '@/hooks/useCurrency';

export interface TimelineTransaction {
    id: string;
    type: 'credit' | 'debit' | 'transfer';
    amount: number;
    description: string | null;
    payee: string | null;
    transaction_date: string;
    is_recurring: boolean;
    tags: string[] | null;
    metadata?: {
        receipt_url?: string;
    } | null;
    account: { id: string; name: string; type: string };
    to_account: { id: string; name: string; type: string } | null;
    category: { id: string; name: string; color: string | null } | null;
}

interface TransactionTimelineProps<T extends TimelineTransaction> {
    transactions: T[];
    onSelect: (tx: T) => void;
    emptyMessage?: string;
}

function formatDateHeading(dateStr: string): string {
    const clean = dateStr.slice(0, 10);
    const today = new Date();
    const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

    if (clean === todayKey) return 'Today';
    if (clean === yesterdayKey) return 'Yesterday';

    const parsed = new Date(`${clean}T00:00:00`);
    if (Number.isNaN(parsed.getTime())) return clean;
    return parsed.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: parsed.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
    });
}

/**
 * Date-grouped transaction feed inspired by modern fintech apps (Wise / Monarch).
 */
export default function TransactionTimeline<T extends TimelineTransaction>({
    transactions,
    onSelect,
    emptyMessage = 'No transactions found matching your filters.',
}: TransactionTimelineProps<T>) {
    const { format } = useCurrency();

    if (transactions.length === 0) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 px-6 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-900">No transactions yet</p>
                <p className="text-xs text-slate-500">{emptyMessage}</p>
            </div>
        );
    }

    const groups: Array<{ dateKey: string; label: string; items: T[]; net: number }> = [];
    const byDate = new Map<string, T[]>();

    for (const tx of transactions) {
        const key = (tx.transaction_date || '').slice(0, 10) || 'Unknown';
        const list = byDate.get(key) ?? [];
        list.push(tx);
        byDate.set(key, list);
    }

    for (const [dateKey, items] of byDate.entries()) {
        const net = items.reduce((sum, item) => {
            if (item.type === 'credit') return sum + Number(item.amount || 0);
            if (item.type === 'debit') return sum - Number(item.amount || 0);
            return sum;
        }, 0);
        groups.push({ dateKey, label: formatDateHeading(dateKey), items, net });
    }

    return (
        <div className="space-y-6">
            {groups.map((group, groupIdx) => (
                <motion.div
                    key={group.dateKey}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: Math.min(groupIdx * 0.04, 0.2), ease: MOTION_EASE }}
                    className="space-y-2"
                >
                    <div className="flex items-center justify-between px-1">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            {group.label}
                        </span>
                        <span
                            className={`text-xs font-semibold tabular-nums ${
                                group.net > 0 ? 'text-emerald-700' : group.net < 0 ? 'text-slate-600' : 'text-slate-400'
                            }`}
                        >
                            {group.net > 0 ? '+' : ''}
                            {format(group.net)}
                        </span>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs divide-y divide-slate-100 overflow-hidden">
                        {group.items.map((tx) => {
                            const isCredit = tx.type === 'credit';
                            const isTransfer = tx.type === 'transfer';

                            return (
                                <button
                                    key={tx.id}
                                    type="button"
                                    onClick={() => onSelect(tx)}
                                    className="w-full text-left px-4 sm:px-5 py-3.5 hover:bg-slate-50/90 active:bg-slate-100/70 transition-colors flex items-center justify-between gap-4 cursor-pointer group"
                                >
                                    <div className="flex items-center gap-3.5 min-w-0">
                                        <div
                                            className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border ${
                                                isCredit
                                                    ? 'bg-emerald-50 border-emerald-200/70 text-emerald-700'
                                                    : isTransfer
                                                    ? 'bg-indigo-50 border-indigo-200/70 text-indigo-700'
                                                    : 'bg-slate-50 border-slate-200 text-slate-700'
                                            }`}
                                        >
                                            {isCredit ? (
                                                <ArrowDownLeft className="h-4 w-4" />
                                            ) : isTransfer ? (
                                                <RefreshCw className="h-4 w-4" />
                                            ) : (
                                                <ArrowUpRight className="h-4 w-4" />
                                            )}
                                        </div>

                                        <div className="min-w-0 space-y-0.5">
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm font-semibold text-slate-900 truncate group-hover:text-slate-950">
                                                    {tx.description || tx.payee || (isTransfer ? 'Account Transfer' : 'Transaction')}
                                                </p>
                                                {tx.is_recurring && (
                                                    <Repeat className="h-3 w-3 text-slate-400 shrink-0" aria-label="Recurring" />
                                                )}
                                                {tx.metadata?.receipt_url && (
                                                    <Paperclip className="h-3 w-3 text-sky-600 shrink-0" aria-label="Has receipt" />
                                                )}
                                            </div>

                                            <div className="flex items-center gap-2 text-xs text-slate-500 flex-wrap">
                                                <span className="truncate">
                                                    {isTransfer && tx.to_account
                                                        ? `${tx.account?.name} → ${tx.to_account.name}`
                                                        : tx.account?.name}
                                                </span>
                                                {tx.category && (
                                                    <>
                                                        <span className="text-slate-300">•</span>
                                                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                                                            <span
                                                                className="h-2 w-2 rounded-full shrink-0"
                                                                style={{ backgroundColor: tx.category.color || '#64748b' }}
                                                            />
                                                            {tx.category.name}
                                                        </span>
                                                    </>
                                                )}
                                                {tx.payee && tx.description && (
                                                    <>
                                                        <span className="text-slate-300 hidden sm:inline">•</span>
                                                        <span className="hidden sm:inline truncate text-slate-400">{tx.payee}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="text-right shrink-0">
                                        <p
                                            className={`text-sm font-bold tabular-nums ${
                                                isCredit
                                                    ? 'text-emerald-700'
                                                    : isTransfer
                                                    ? 'text-indigo-700'
                                                    : 'text-slate-900'
                                            }`}
                                        >
                                            {isCredit ? '+' : isTransfer ? '' : '-'}
                                            {format(tx.amount)}
                                        </p>
                                    </div>
                                </button>
                            );
                        })}
                    </div>
                </motion.div>
            ))}
        </div>
    );
}
