import { useEffect, useRef } from 'react';
import { useInView, useMotionValue, useSpring } from 'motion/react';

interface MotionNumberTickerProps {
    value: number;
    formatFn: (val: number) => string;
    className?: string;
}

/**
 * Spring-interpolated numeric/currency counter with tabular-nums alignment.
 */
export function MotionNumberTicker({
    value,
    formatFn,
    className = '',
}: MotionNumberTickerProps) {
    const ref = useRef<HTMLSpanElement>(null);
    const motionVal = useMotionValue(0);
    const spring = useSpring(motionVal, { stiffness: 180, damping: 26, mass: 0.8 });
    const isInView = useInView(ref, { once: true });

    useEffect(() => {
        if (isInView) {
            motionVal.set(value);
        }
    }, [isInView, value, motionVal]);

    useEffect(() => {
        return spring.on('change', (latest) => {
            if (ref.current) {
                ref.current.textContent = formatFn(latest);
            }
        });
    }, [spring, formatFn]);

    return (
        <span ref={ref} className={`tabular-nums ${className}`}>
            {formatFn(value)}
        </span>
    );
}
