import { memo } from 'react';
import { Link } from '@inertiajs/react';
import { Landmark } from 'lucide-react';
import { WidgetShell, WidgetRow, WidgetEmpty } from '@/Components/Dashboard/WidgetParts';
import { formatDisplayDate } from '@/lib/formatters';
import { useCurrency } from '@/hooks/useCurrency';
import type { UpcomingDebtItem } from '@/types/dashboard';

function dueLabel(debt: UpcomingDebtItem): string {
    if (debt.is_overdue) return 'OVERDUE';
    if (debt.days_until_due === 0) return 'DUE TODAY';
    if (debt.days_until_due != null && debt.days_until_due > 0) return `DUE IN ${debt.days_until_due}D`;
    return 'NO DATE';
}

function UpcomingDebtsWidget({ upcoming = [] }: { upcoming?: UpcomingDebtItem[] }) {
    const { format } = useCurrency();
    return (
        <WidgetShell
            eyebrow="LIABILITY SCHEDULE"
            title="Upcoming Debt Payments"
            actionHref={route('debts.index')}
            actionLabel={`View All (${upcoming.length})`}
        >
            {upcoming.length === 0 ? (
                <WidgetEmpty
                    message="No upcoming debt payments scheduled."
                    actionLabel="Manage Debts"
                    actionHref={route('debts.index')}
                />
            ) : (
                <div className="space-y-2.5">
                    {upcoming.map((debt) => (
                        <Link key={debt.id} href={route('debts.index')} className="block">
                            <WidgetRow
                                icon={Landmark}
                                iconTone={debt.is_overdue ? 'text-rose-700' : 'text-slate-900'}
                                label={debt.name}
                                meta={`${debt.type ? debt.type.replace(/_/g, ' ').toUpperCase() : 'LIABILITY'} · ${debt.next_payment_date ? formatDisplayDate(debt.next_payment_date) : 'No date'}`}
                                value={format(debt.minimum_payment ?? 0)}
                                sub="MIN DUE"
                                valueTone={debt.is_overdue ? 'text-rose-700' : 'text-slate-900'}
                                badge={
                                    <span
                                        className={`text-[10px] font-mono font-bold px-1.5 py-0.5 shrink-0 ${
                                            debt.is_overdue
                                                ? 'text-rose-800 border border-rose-700 bg-rose-50'
                                                : debt.days_until_due == null
                                                  ? 'text-slate-400 border border-dashed border-slate-300 bg-white'
                                                  : 'text-slate-500 border border-slate-300 bg-white'
                                        }`}
                                    >
                                        {dueLabel(debt)}
                                    </span>
                                }
                            />
                        </Link>
                    ))}
                </div>
            )}
        </WidgetShell>
    );
}

export default memo(UpcomingDebtsWidget);
