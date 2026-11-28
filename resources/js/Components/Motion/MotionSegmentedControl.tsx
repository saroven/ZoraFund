import { ReactNode } from 'react';
import { motion } from 'motion/react';
import { MOTION_SPRING } from './MotionPrimitives';

export interface SegmentedOption<T extends string> {
    key: T;
    label: ReactNode;
    icon?: ReactNode;
}

interface MotionSegmentedControlProps<T extends string> {
    options: readonly SegmentedOption<T>[];
    value: T;
    onChange: (value: T) => void;
    layoutId: string;
    className?: string;
    size?: 'sm' | 'md';
}

/**
 * Shared-element spring pill segmented control inspired by Motion Brew tabs.
 */
export function MotionSegmentedControl<T extends string>({
    options,
    value,
    onChange,
    layoutId,
    className = '',
    size = 'md',
}: MotionSegmentedControlProps<T>) {
    const pad = size === 'sm' ? 'px-2.5 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs';

    return (
        <div
            className={`inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200 overflow-x-auto no-scrollbar max-w-full ${className}`}
            role="tablist"
        >
            {options.map((opt) => {
                const active = opt.key === value;
                return (
                    <button
                        key={opt.key}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(opt.key)}
                        className={`relative inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${pad} ${
                            active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                    >
                        {active && (
                            <motion.span
                                layoutId={layoutId}
                                transition={MOTION_SPRING}
                                className="absolute inset-0 rounded-lg bg-slate-900 shadow-xs"
                                aria-hidden="true"
                            />
                        )}
                        {opt.icon && <span className="relative z-10 inline-flex">{opt.icon}</span>}
                        <span className="relative z-10">{opt.label}</span>
                    </button>
                );
            })}
        </div>
    );
}
