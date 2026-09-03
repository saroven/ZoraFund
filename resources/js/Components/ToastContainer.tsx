import { usePage } from '@inertiajs/react';
import { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export default function ToastContainer() {
    const { flash } = usePage().props as any;
    const [toast, setToast] = useState<{ id: number; message: string; type: 'success' | 'error' | 'info' } | null>(null);

    useEffect(() => {
        if (flash?.success) {
            setToast({ id: Date.now(), message: flash.success, type: 'success' });
        } else if (flash?.error) {
            setToast({ id: Date.now(), message: flash.error, type: 'error' });
        } else if (flash?.info) {
            setToast({ id: Date.now(), message: flash.info, type: 'info' });
        }
    }, [flash]);

    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => {
                setToast(null);
            }, 4500);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    if (!toast) return null;

    return (
        <div className="fixed bottom-6 right-6 z-[9999] max-w-sm w-full transition-all duration-300 ease-out">
            <div className={`p-4 border-2 shadow-xl flex items-start gap-3 bg-white ${
                toast.type === 'success' ? 'border-slate-900 text-slate-900' :
                toast.type === 'error' ? 'border-red-600 text-red-900 bg-red-50' :
                'border-blue-600 text-blue-900 bg-blue-50'
            }`}>
                {toast.type === 'success' && <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />}
                {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />}
                {toast.type === 'info' && <Info className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />}

                <div className="flex-1 min-w-0">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest block text-slate-500">
                        {toast.type === 'success' ? 'SYSTEM CONFIRMATION' : toast.type === 'error' ? 'SYSTEM ALERT' : 'SYSTEM INFO'}
                    </span>
                    <p className="text-xs font-mono font-bold leading-snug break-words mt-0.5 text-slate-900">
                        {toast.message}
                    </p>
                </div>

                <button
                    onClick={() => setToast(null)}
                    className="p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
                    aria-label="Close notification"
                >
                    <X className="h-4 w-4" />
                </button>
            </div>
        </div>
    );
}
