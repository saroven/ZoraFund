import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

/* Shared admin KPI tile: bordered ledger card with eyebrow, mono metric, sub-line. */
export function AdminKpi({
    label,
    value,
    sub,
    icon: Icon,
    valueTone = 'text-slate-900',
}: {
    label: string;
    value: ReactNode;
    sub: string;
    icon?: LucideIcon;
    valueTone?: string;
}) {
    return (
        <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
            <div className="flex items-center justify-between">
                <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                    {label}
                </span>
                {Icon && <Icon className="h-4 w-4 text-slate-700 shrink-0" />}
            </div>
            <p className={`font-mono text-xl sm:text-3xl font-bold tabular-nums truncate ${valueTone}`}>
                {value}
            </p>
            <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                {sub}
            </span>
        </div>
    );
}

type BadgeTone = 'active' | 'suspended' | 'deleted' | 'neutral' | 'danger';

const BADGE_TONES: Record<BadgeTone, string> = {
    active: 'border-emerald-300 text-emerald-900 bg-emerald-50',
    suspended: 'border-amber-300 text-amber-900 bg-amber-50',
    deleted: 'border-rose-300 text-rose-800 bg-rose-50',
    danger: 'border-rose-700 text-white bg-rose-700',
    neutral: 'border-slate-300 text-slate-600 bg-slate-100',
};

/* Shared admin status badge — single source for access-state pills. */
export function StatusBadge({ tone = 'neutral', children }: { tone?: BadgeTone; children: ReactNode }) {
    return (
        <span className={`text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border ${BADGE_TONES[tone]}`}>
            {children}
        </span>
    );
}
