import { Link } from '@inertiajs/react';
import { ArrowRight, LucideIcon, Plus } from 'lucide-react';
import { ReactNode } from 'react';

/* Canonical dashboard card shell: eyebrow + serif H3 + optional header action. */
export function WidgetShell({
    eyebrow,
    title,
    actionHref,
    actionLabel = 'View All',
    actionNode,
    children,
}: {
    eyebrow: string;
    title: string;
    actionHref?: string;
    actionLabel?: string;
    actionNode?: ReactNode;
    children: ReactNode;
}) {
    return (
        <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-6 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-5 pb-3 border-b border-slate-200">
                <div>
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                        {eyebrow}
                    </span>
                    <h3 className="font-serif text-xl font-bold text-slate-900">{title}</h3>
                </div>
                {actionNode ? (
                    actionNode
                ) : actionHref ? (
                    <Link
                        href={actionHref}
                        className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 rounded-md"
                        title={actionLabel}
                    >
                        <span>{actionLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                ) : null}
            </div>
            {children}
        </div>
    );
}

/* Canonical ledger row: 32px icon box + label/meta + badge/value + optional share bar. */
export function WidgetRow({
    icon: Icon,
    iconTone = 'text-slate-900',
    label,
    meta,
    value,
    sub,
    valueTone = 'text-slate-900',
    badge,
    bar,
    barLabel,
    swatch,
}: {
    icon?: LucideIcon;
    iconTone?: string;
    label: ReactNode;
    meta?: ReactNode;
    value: ReactNode;
    sub?: ReactNode;
    valueTone?: string;
    badge?: ReactNode;
    bar?: { pct: number; colorClass?: string; colorStyle?: string };
    barLabel?: string;
    swatch?: string;
}) {
    return (
        <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/70 space-y-1.5">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    {Icon && (
                        <div className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0">
                            <Icon className={`h-4 w-4 ${iconTone}`} />
                        </div>
                    )}
                    {swatch && (
                        <span
                            className="h-3 w-3 rounded-full shrink-0 border border-slate-900/15"
                            style={{ backgroundColor: swatch }}
                            aria-hidden="true"
                        />
                    )}
                    <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 truncate">{label}</p>
                        {meta && <p className="text-[11px] text-slate-500 truncate">{meta}</p>}
                    </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 ml-2">
                    {badge}
                    <div className="text-right">
                        <p className={`text-xs font-semibold tabular-nums ${valueTone}`}>{value}</p>
                        {sub && <p className="text-[11px] text-slate-500 mt-0.5">{sub}</p>}
                    </div>
                </div>
            </div>
            {bar && (
                <div
                    className="w-full rounded-full bg-slate-200/70 h-1.5 overflow-hidden"
                    role="progressbar"
                    aria-valuenow={Math.min(100, Math.round(bar.pct))}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={barLabel ?? 'Share of total'}
                >
                    <div
                        className={`h-full rounded-full transition-all duration-300 ${bar.colorClass ?? ''}`}
                        style={{ width: `${Math.min(100, bar.pct)}%`, ...(bar.colorStyle ? { backgroundColor: bar.colorStyle } : {}) }}
                    />
                </div>
            )}
        </div>
    );
}

/* Canonical share badge for row values. */
export function WidgetBadge({ children }: { children: ReactNode }) {
    return (
        <span className="text-slate-600 font-semibold rounded-md border border-slate-200 px-1.5 py-0.5 bg-white text-[10px] tabular-nums shrink-0">
            {children}
        </span>
    );
}

/* Canonical empty state: dashed box + activating CTA (link or button). */
export function WidgetEmpty({
    message,
    actionLabel,
    actionHref,
    onAction,
}: {
    message: string;
    actionLabel: string;
    actionHref?: string;
    onAction?: () => void;
}) {
    const cta =
        'w-full py-2 px-3 rounded-lg border border-slate-900 hover:bg-slate-900 hover:text-white text-slate-900 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';

    return (
        <div className="py-6 text-center space-y-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/50">
            <p className="text-xs text-slate-500">{message}</p>
            {actionHref ? (
                <Link href={actionHref} className={`${cta} mx-auto w-auto inline-flex px-5`}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>{actionLabel}</span>
                </Link>
            ) : (
                <button type="button" onClick={onAction} className={`${cta} mx-auto w-auto inline-flex px-5`}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>{actionLabel}</span>
                </button>
            )}
        </div>
    );
}

/* Skeleton rows matching WidgetRow geometry. Pulse disabled under reduced motion. */
export function WidgetSkeleton({ rows = 4 }: { rows?: number }) {
    return (
        <div className="space-y-3" aria-hidden="true">
            {Array.from({ length: rows }).map((_, i) => (
                <div key={i} className="flex items-center gap-3 p-3.5 rounded-lg border border-slate-200 bg-slate-50/70">
                    <div className="h-8 w-8 rounded-lg bg-slate-200 motion-safe:animate-pulse shrink-0" />
                    <div className="flex-1 space-y-2 min-w-0">
                        <div className="h-3 w-2/3 rounded bg-slate-200 motion-safe:animate-pulse" />
                        <div className="h-2 w-1/3 rounded bg-slate-100 motion-safe:animate-pulse" />
                    </div>
                    <div className="h-4 w-16 rounded bg-slate-200 motion-safe:animate-pulse shrink-0" />
                </div>
            ))}
        </div>
    );
}

/* Full-dashboard skeleton mirroring Dashboard.tsx grid order. */
export function DashboardSkeleton() {
    return (
        <div className="space-y-8" aria-hidden="true">
            <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-5 sm:p-8 space-y-3">
                <div className="h-3 w-48 rounded bg-slate-200 motion-safe:animate-pulse" />
                <div className="h-12 w-72 max-w-full rounded bg-slate-200 motion-safe:animate-pulse" />
                <div className="h-14 w-full rounded bg-slate-100 motion-safe:animate-pulse" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 rounded-xl border border-slate-200 shadow-xs bg-white p-6">
                    <WidgetSkeleton rows={3} />
                </div>
                <div className="lg:col-span-5 rounded-xl border border-slate-200 shadow-xs bg-white p-6">
                    <WidgetSkeleton rows={3} />
                </div>
                <div className="lg:col-span-7 rounded-xl border border-slate-200 shadow-xs bg-white p-6">
                    <WidgetSkeleton rows={3} />
                </div>
                <div className="lg:col-span-5 rounded-xl border border-slate-200 shadow-xs bg-white p-6">
                    <WidgetSkeleton rows={3} />
                </div>
            </div>
        </div>
    );
}
