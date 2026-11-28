import { PropsWithChildren, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';

export const MOTION_SPRING = {
    type: 'spring' as const,
    stiffness: 420,
    damping: 32,
    mass: 0.8,
};

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export function MotionFadeIn({
    children,
    delay = 0,
    y = 10,
    className = '',
}: PropsWithChildren<{ delay?: number; y?: number; className?: string }>) {
    return (
        <motion.div
            initial={{ opacity: 0, y }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, delay, ease: MOTION_EASE }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function MotionStaggerList({
    children,
    className = '',
}: PropsWithChildren<{ className?: string }>) {
    return (
        <motion.div
            initial="hidden"
            animate="visible"
            variants={{
                hidden: {},
                visible: {
                    transition: {
                        staggerChildren: 0.045,
                    },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function MotionStaggerItem({
    children,
    className = '',
}: PropsWithChildren<{ className?: string }>) {
    return (
        <motion.div
            variants={{
                hidden: { opacity: 0, y: 8 },
                visible: {
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.28, ease: MOTION_EASE },
                },
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function MotionScaleTap({
    children,
    className = '',
}: PropsWithChildren<{ className?: string }>) {
    return (
        <motion.div
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.985 }}
            transition={{ duration: 0.14 }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function MotionAccordion({
    open,
    children,
    className = '',
}: PropsWithChildren<{ open: boolean; className?: string }>) {
    return (
        <AnimatePresence initial={false}>
            {open && (
                <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.24, ease: MOTION_EASE }}
                    className={`overflow-hidden ${className}`}
                >
                    {children}
                </motion.div>
            )}
        </AnimatePresence>
    );
}

export function MotionTabPill({
    layoutId,
    className = 'bg-slate-900',
}: {
    layoutId: string;
    className?: string;
}) {
    return (
        <motion.span
            layoutId={layoutId}
            transition={MOTION_SPRING}
            className={`absolute inset-0 ${className}`}
            aria-hidden="true"
        />
    );
}

export function MotionReveal({
    children,
    delay = 0,
    className = '',
}: {
    children: ReactNode;
    delay?: number;
    className?: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.42, delay, ease: MOTION_EASE }}
            className={className}
        >
            {children}
        </motion.div>
    );
}
