import { Link } from '@inertiajs/react';
import { ArrowRight, LucideIcon, Plus } from 'lucide-react';
import { ReactNode } from 'react';

/* Canonical dashboard card shell: eyebrow + serif H3 + optional header action. */
export function WidgetShell({
    eyebrow,
    title,
    actionHref,
    actionLabel = 'View All',
    children,
}: {
    eyebrow: string;
    title: string;
    actionHref?: string;
    actionLabel?: string;
    children: ReactNode;
}) {
    return (
        <div className="border-2 border-slate-900 bg-white p-6 h-full flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-5 pb-3 border-b border-slate-200">
                <div>
                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                        {eyebrow}
                    </span>
                    <h3 className="font-serif text-xl font-bold text-slate-900">{title}</h3>
                </div>
                {actionHref && (
                    <Link
                        href={actionHref}
                        className="text-xs font-mono font-bold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 rounded-xs"
                        title={actionLabel}
                    >
                        <span>{actionLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                )}
            </div>
            {children}
        </div>
    );
}

/* Canonical ledger row: 32px icon box + label/meta + right-aligned mono value. */
export function WidgetRow({
    icon: Icon,
    iconTone = 'text-slate-900',
    label,
    meta,
    value,
    sub,
    valueTone = 'text-slate-900',
}: {
    icon?: LucideIcon;
    iconTone?: string;
    label: ReactNode;
    meta?: ReactNode;
    value: ReactNode;
    sub?: ReactNode;
    valueTone?: string;
}) {
    return (
        <div className="flex items-center justify-between gap-3 p-3.5 border border-slate-200 bg-background">
            <div className="flex items-center gap-3 min-w-0">
                {Icon && (
                    <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center shrink-0">
                        <Icon className={`h-4 w-4 ${iconTone}`} />
                    </div>
                )}
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{label}</p>
                    {meta && <p className="text-[10px] font-mono text-slate-500 truncate">{meta}</p>}
                </div>
            </div>
            <div className="text-right shrink-0 ml-2">
                <p className={`text-xs font-mono font-bold tabular-nums ${valueTone}`}>{value}</p>
                {sub && <p className="text-[10px] font-mono text-slate-500 mt-0.5">{sub}</p>}
            </div>
        </div>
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
        'w-full py-2.5 px-3 border border-slate-900 hover:bg-slate-900 hover:text-white text-slate-900 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900';

    return (
        <div className="py-6 text-center space-y-4 border border-dashed border-slate-300 bg-background">
            <p className="text-xs font-mono text-slate-500">{message}</p>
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
