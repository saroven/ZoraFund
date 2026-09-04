export type ProgressVariant = 'default' | 'success' | 'warning' | 'danger';

export const progressVariants: Record<ProgressVariant, string> = {
    default: 'bg-slate-900',
    success: 'bg-emerald-800',
    warning: 'bg-amber-500',
    danger: 'bg-rose-600',
};

interface ProgressBarProps {
    value: number;
    max?: number;
    variant?: ProgressVariant;
    ariaLabel: string;
    className?: string;
    barClassName?: string;
    size?: 'sm' | 'md';
}

export default function ProgressBar({
    value,
    max = 100,
    variant = 'default',
    ariaLabel,
    className = '',
    barClassName = '',
    size = 'sm',
}: ProgressBarProps) {
    const clampedPct = Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0));
    const heightClass = size === 'md' ? 'h-2' : 'h-1.5';

    return (
        <div
            className={`w-full bg-slate-100 ${heightClass} border border-slate-300 overflow-hidden ${className}`}
            role="progressbar"
            aria-valuenow={Math.round(clampedPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={ariaLabel}
        >
            <div
                className={`h-full transition-all duration-300 ${progressVariants[variant]} ${barClassName}`}
                style={{ width: `${clampedPct}%` }}
            />
        </div>
    );
}
