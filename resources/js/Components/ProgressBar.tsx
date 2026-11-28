import { motion } from 'motion/react';
import { MOTION_EASE } from '@/Components/Motion/MotionPrimitives';

export type ProgressVariant = 'default' | 'success' | 'warning' | 'danger';

export const progressVariants: Record<ProgressVariant, string> = {
    default: 'bg-slate-900',
    success: 'bg-emerald-600',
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
    pacePercentage?: number;
}

export default function ProgressBar({
    value,
    max = 100,
    variant = 'default',
    ariaLabel,
    className = '',
    barClassName = '',
    size = 'sm',
    pacePercentage,
}: ProgressBarProps) {
    const clampedPct = Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0));
    const heightClass = size === 'md' ? 'h-2' : 'h-1.5';

    return (
        <div
            className={`relative w-full rounded-full bg-slate-100 ${heightClass} overflow-visible ${className}`}
            role="progressbar"
            aria-valuenow={Math.round(clampedPct)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={ariaLabel}
        >
            <div className="w-full h-full rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${clampedPct}%` }}
                    transition={{ duration: 0.65, ease: MOTION_EASE }}
                    className={`h-full rounded-full ${progressVariants[variant]} ${barClassName}`}
                />
            </div>
            {typeof pacePercentage === 'number' && pacePercentage > 0 && pacePercentage < 100 && (
                <div
                    className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-slate-900/60 rounded-full pointer-events-none"
                    style={{ left: `${pacePercentage}%` }}
                    title={`Month pace: ${Math.round(pacePercentage)}%`}
                />
            )}
        </div>
    );
}
