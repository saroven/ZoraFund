import { PropsWithChildren, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { MOTION_EASE, MOTION_SPRING } from './MotionPrimitives';

interface MotionDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    widthClass?: string;
    ariaLabel?: string;
}

/**
 * Spring-animated slide-over drawer with backdrop fade and Escape key dismissal.
 */
export function MotionDrawer({
    isOpen,
    onClose,
    widthClass = 'max-w-md',
    ariaLabel = 'Detail panel',
    children,
}: PropsWithChildren<MotionDrawerProps>) {
    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-50 overflow-hidden" role="dialog" aria-modal="true" aria-label={ariaLabel}>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: MOTION_EASE }}
                        onClick={onClose}
                        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
                    />
                    <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-8">
                        <motion.div
                            initial={{ x: '100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '100%' }}
                            transition={MOTION_SPRING}
                            className={`pointer-events-auto w-screen ${widthClass} bg-white border-l border-slate-200 shadow-2xl flex flex-col justify-between font-sans`}
                        >
                            {children}
                        </motion.div>
                    </div>
                </div>
            )}
        </AnimatePresence>
    );
}
