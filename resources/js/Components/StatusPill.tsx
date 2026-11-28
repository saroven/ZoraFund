import { ReactNode } from 'react';

export type PillVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'info';

export const pillVariants: Record<PillVariant, string> = {
    success: 'border-emerald-800 bg-emerald-50 text-emerald-950',
    warning: 'border-amber-600 bg-amber-50 text-amber-950',
    danger: 'border-rose-600 bg-rose-50 text-rose-950',
    neutral: 'border-slate-300 bg-background text-slate-900',
    info: 'border-slate-900 bg-slate-100 text-slate-900',
};

interface StatusPillProps {
    children: ReactNode;
    variant?: PillVariant;
    className?: string;
}

export default function StatusPill({ children, variant = 'neutral', className = '' }: StatusPillProps) {
    return (
        <span
            className={`text-[10px] font-sans font-semibold px-2.5 py-0.5 rounded-full border tracking-wide inline-flex items-center ${pillVariants[variant]} ${className}`}
        >
            {children}
        </span>
    );
}
