import { useState } from 'react';
import { Link } from '@inertiajs/react';
import {
    ArrowUpRight,
    ArrowDownLeft,
    RefreshCw,
    Plus,
    Check
} from 'lucide-react';
import SettleRecurringModal, { SettleRecurringItem, SettleAccountOption } from '@/Components/SettleRecurringModal';
import { formatCurrency, formatDisplayDate } from '@/lib/formatters';
import { WidgetShell, WidgetEmpty } from '@/Components/Dashboard/WidgetParts';

export interface RecurringItem extends SettleRecurringItem {
    days_until_due: number;
    is_overdue: boolean;
    is_due_soon: boolean;
    account?: { id: string; name: string; type: string };
    to_account?: { id: string; name: string; type: string } | null;
}

export interface RecurringSummary {
    active_count: number;
    overdue_count: number;
    due_soon_count: number;
    monthly_inflow: number;
    monthly_outflow: number;
    net_monthly: number;
}

interface Props {
    upcoming?: RecurringItem[];
    summary?: RecurringSummary;
    accounts?: SettleAccountOption[];
}

export default function UpcomingRecurringWidget({
    upcoming = [],
    summary,
    accounts = [],
}: Props) {
    const [settleModalOpen, setSettleModalOpen] = useState(false);
    const [settleItem, setSettleItem] = useState<RecurringItem | null>(null);

    const openSettleModal = (item: RecurringItem) => {
        setSettleItem(item);
        setSettleModalOpen(true);
    };

    const closeSettleModal = () => {
        setSettleModalOpen(false);
        setSettleItem(null);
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

    return (
        <WidgetShell
            eyebrow="COMMITMENT VELOCITY"
            title="Upcoming Due Schedules"
            actionHref={route('recurring.index')}
            actionLabel={`View All (${summary?.active_count ?? upcoming.length})`}
        >
            {upcoming.length === 0 ? (
                <WidgetEmpty
                    message="No upcoming recurring commitments due."
                    actionLabel="Set Up Schedule"
                    actionHref={route('recurring.index')}
                />
            ) : (
                <div className="space-y-3">
                    {upcoming.map((item) => {
                        const isOverdue = item.is_overdue;
                        const isDueSoon = item.is_due_soon;

                        let badgeLabel = `Due in ${item.days_until_due}d`;
                        let badgeClass = 'border-slate-300 text-slate-700 bg-white';

                        if (isOverdue) {
                            badgeLabel = `Overdue (${Math.abs(item.days_until_due)}d)`;
                            badgeClass = 'border-rose-300 bg-rose-50 text-rose-800 font-bold';
                        } else if (item.days_until_due === 0) {
                            badgeLabel = 'Due Today';
                            badgeClass = 'border-amber-300 bg-amber-50 text-amber-900 font-bold';
                        } else if (item.days_until_due === 1) {
                            badgeLabel = 'Due Tomorrow';
                            badgeClass = 'border-amber-300 bg-amber-50 text-amber-900 font-bold';
                        } else if (isDueSoon) {
                            badgeLabel = `Due in ${item.days_until_due}d`;
                            badgeClass = 'border-amber-300 bg-amber-50 text-amber-900';
                        }

                        const IconComponent = getTypeIcon(item.type);
                        const tone =
                            item.type === 'income'
                                ? 'text-emerald-800'
                                : item.type === 'transfer'
                                ? 'text-blue-800'
                                : 'text-slate-900';

                        return (
                            <div
                                key={item.id}
                                className="p-3.5 border border-slate-200 bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors hover:border-slate-300"
                            >
                                {/* Left: Type Icon + Name + Badges + Account Meta */}
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center shrink-0">
                                        <IconComponent className={`h-4 w-4 ${tone}`} />
                                    </div>
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <span className="font-bold text-slate-900 text-xs truncate">
                                                {item.name}
                                            </span>
                                            <span className={`px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider border ${badgeClass} shrink-0`}>
                                                {badgeLabel}
                                            </span>
                                            {item.category && (
                                                <span className="text-[10px] font-mono border border-slate-300 px-1.5 py-0.5 bg-white text-slate-700 shrink-0">
                                                    {item.category.name}
                                                </span>
                                            )}
                                        </div>
                                        <p className="text-[10px] font-mono text-slate-500 mt-0.5 truncate">
                                            {item.account?.name || 'Account'} • <span className="capitalize">{item.frequency}</span>
                                        </p>
                                    </div>
                                </div>

                                {/* Right: Amount & Due Date + Settle CTA Button */}
                                <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
                                    <div className="text-left sm:text-right">
                                        <p className={`text-xs font-mono font-bold tabular-nums ${tone}`}>
                                            {item.type === 'income' ? '+' : '-'}{formatCurrency(item.amount)}
                                        </p>
                                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                                            Due: {formatDisplayDate(item.next_due_date)}
                                        </p>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => openSettleModal(item)}
                                        className="px-3 py-1.5 bg-slate-900 text-white hover:bg-slate-800 font-mono text-xs font-bold uppercase tracking-wider transition-colors inline-flex items-center gap-1.5 cursor-pointer shrink-0 border border-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                                        title={`Settle ${item.name}`}
                                        aria-label={`Settle ${item.name}`}
                                    >
                                        <Check className="h-3.5 w-3.5" />
                                        <span>Settle</span>
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Bottom Summary Bar & Action CTA */}
            <div className="mt-5 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between text-xs font-mono mb-3">
                    <span className="text-slate-500 uppercase">Monthly Commitment</span>
                    <span className="font-bold text-slate-900 tabular-nums">
                        {formatCurrency(summary?.monthly_outflow || 0)}
                    </span>
                </div>
                <Link
                    href={route('recurring.index')}
                    className="w-full py-2.5 px-3 border border-slate-900 hover:bg-slate-900 hover:text-white text-slate-900 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Manage Recurring Schedules</span>
                </Link>
            </div>

            {/* Unified Settle Modal */}
            <SettleRecurringModal
                isOpen={settleModalOpen}
                onClose={closeSettleModal}
                item={settleItem}
                accounts={accounts}
            />
        </WidgetShell>
    );
}