import { usePage } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MOTION_SPRING } from '@/Components/Motion/MotionPrimitives';

interface Toast {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
}

export default function ToastContainer() {
    const { flash } = usePage().props as any;
    const [toasts, setToasts] = useState<Toast[]>([]);

    useEffect(() => {
        let newToast: Toast | null = null;
        if (flash?.success) {
            newToast = { id: Date.now(), message: flash.success, type: 'success' };
        } else if (flash?.error) {
            newToast = { id: Date.now(), message: flash.error, type: 'error' };
        } else if (flash?.info) {
            newToast = { id: Date.now(), message: flash.info, type: 'info' };
        } else if (flash?.status) {
            newToast = { id: Date.now(), message: flash.status, type: 'success' };
        }

        if (newToast) {
            setToasts(prev => [...prev, newToast!]);
        }
    }, [flash]);

    useEffect(() => {
        if (toasts.length > 0) {
            const timer = setTimeout(() => {
                setToasts(prev => prev.slice(1));
            }, 4500);
            return () => clearTimeout(timer);
        }
    }, [toasts]);

    return (
        <div 
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-[70] max-w-sm w-full flex flex-col gap-2 pointer-events-none"
        >
            <AnimatePresence>
                {toasts.map((toast) => (
                    <motion.div 
                        key={toast.id}
                        layout
                        initial={{ opacity: 0, y: 16, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, x: 24, scale: 0.96 }}
                        transition={MOTION_SPRING}
                        className={`p-4 border border-slate-900/15 rounded-lg shadow-xl flex items-start gap-3 pointer-events-auto ${
                            toast.type === 'success' ? 'border-emerald-800/40 bg-emerald-50 text-emerald-950' :
                            toast.type === 'error' ? 'border-rose-600/40 bg-rose-50 text-rose-950' :
                            'bg-white text-slate-900'
                        }`}
                    >
                        {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 text-emerald-800 shrink-0 mt-0.5" />}
                        {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-rose-700 shrink-0 mt-0.5" />}
                        {toast.type === 'info' && <Info className="h-5 w-5 text-slate-700 shrink-0 mt-0.5" />}

                        <div className="flex-1 min-w-0">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-widest block text-slate-500">
                                {toast.type === 'success' ? 'SYSTEM CONFIRMATION' : toast.type === 'error' ? 'SYSTEM ALERT' : 'SYSTEM INFO'}
                            </span>
                            <p className="text-xs font-mono font-bold leading-snug break-words mt-0.5 text-slate-900">
                                {toast.message}
                            </p>
                        </div>

                        <button
                            onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
                            className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
                            aria-label="Close notification"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </motion.div>
                ))}
            </AnimatePresence>
        </div>
    );
}
