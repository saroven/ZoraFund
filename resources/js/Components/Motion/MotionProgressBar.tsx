import { motion } from 'motion/react';
import { MOTION_EASE } from './MotionPrimitives';

interface MotionProgressBarProps {
    percentage: number;
    colorClass?: string;
    heightClass?: string;
    pacePercentage?: number;
    ariaLabel?: string;
}

/**
 * Spring-animated progress bar with optional month-pace marker line.
 */
export function MotionProgressBar({
    percentage,
    colorClass = 'bg-slate-900',
    heightClass = 'h-2',
    pacePercentage,
    ariaLabel = 'Progress',
}: MotionProgressBarProps) {
    const clamped = Math.max(0, Math.min(100, percentage));

    return (
        <div
            className={`relative w-full rounded-full bg-slate-100 overflow-visible ${heightClass}`}
            role="progressbar"
            aria-valuenow={Math.round(clamped)}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={ariaLabel}
        >
            <div className="w-full h-full rounded-full overflow-hidden">
                <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${clamped}%` }}
                    transition={{ duration: 0.65, ease: MOTION_EASE }}
                    className={`h-full rounded-full ${colorClass}`}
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
