import Modal from '@/Components/Modal';
import SecondaryButton from '@/Components/SecondaryButton';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    tone?: 'danger' | 'primary';
    processing?: boolean;
}

/**
 * Reusable in-app confirmation modal replacing native window.confirm() calls.
 */
export default function ConfirmDialog({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    tone = 'danger',
    processing = false,
}: ConfirmDialogProps) {
    return (
        <Modal show={isOpen} onClose={onClose} maxWidth="sm">
            <div className="p-6 space-y-5 bg-white font-sans">
                <div className="flex items-start gap-3.5">
                    <div
                        className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                            tone === 'danger'
                                ? 'bg-rose-50 text-rose-600 border border-rose-200'
                                : 'bg-slate-100 text-slate-900 border border-slate-200'
                        }`}
                    >
                        <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div className="space-y-1.5">
                        <h3 className="text-base font-bold text-slate-900">{title}</h3>
                        <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
                    </div>
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                    <SecondaryButton type="button" onClick={onClose} disabled={processing}>
                        {cancelLabel}
                    </SecondaryButton>
                    <button
                        type="button"
                        disabled={processing}
                        onClick={() => {
                            onConfirm();
                            onClose();
                        }}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50 ${
                            tone === 'danger'
                                ? 'bg-rose-600 hover:bg-rose-700'
                                : 'bg-slate-900 hover:bg-slate-800'
                        }`}
                    >
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
