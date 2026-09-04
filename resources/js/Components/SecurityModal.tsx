import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { Fragment } from 'react';
import { ShieldCheck, X, Check, Lock, Database, FileText } from 'lucide-react';

interface SecurityModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function SecurityModal({ isOpen, onClose }: SecurityModalProps) {
    return (
        <Transition show={isOpen} as={Fragment}>
            <Dialog
                as="div"
                className="relative z-50"
                onClose={onClose}
                aria-describedby="security-modal-description"
            >
                <TransitionChild
                    as={Fragment}
                    enter="ease-out duration-300"
                    enterFrom="opacity-0"
                    enterTo="opacity-100"
                    leave="ease-in duration-200"
                    leaveFrom="opacity-100"
                    leaveTo="opacity-0"
                >
                    <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs" />
                </TransitionChild>

                <div className="fixed inset-0 overflow-y-auto">
                    <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-6">
                        <TransitionChild
                            as={Fragment}
                            enter="ease-out duration-300"
                            enterFrom="opacity-0 scale-95"
                            enterTo="opacity-100 scale-100"
                            leave="ease-in duration-200"
                            leaveFrom="opacity-100 scale-100"
                            leaveTo="opacity-0 scale-95"
                        >
                            <DialogPanel className="w-full max-w-2xl transform overflow-hidden rounded-xs bg-white p-6 sm:p-10 text-left align-middle shadow-2xl transition-all border-2 border-slate-900">
                                <div className="flex items-center justify-between border-b border-slate-200 pb-5">
                                    <div className="flex items-center gap-3">
                                        <div className="h-9 w-9 bg-emerald-100 text-emerald-800 flex items-center justify-center rounded-xs">
                                            <ShieldCheck className="h-5 w-5 text-emerald-700" />
                                        </div>
                                        <div>
                                            <DialogTitle as="h3" className="font-serif text-2xl font-bold text-slate-900">
                                                Security & Privacy Guarantee
                                            </DialogTitle>
                                            <p className="text-xs font-mono text-slate-500">
                                                ZoraFund Architecture Specification
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="p-2 text-slate-400 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 rounded-xs cursor-pointer"
                                        aria-label="Close modal"
                                    >
                                        <X className="h-5 w-5" />
                                    </button>
                                </div>

                                <div id="security-modal-description" className="mt-6 space-y-6 text-sm text-slate-700">
                                    <div className="space-y-4">
                                        <div className="flex gap-4 items-start">
                                            <div className="p-2 bg-slate-100 text-slate-900 rounded-xs mt-0.5">
                                                <Lock className="h-4 w-4" />
                                            </div>
                                            <div className="space-y-1">
                                                <h4 className="font-bold text-slate-900">Zero Bank Credentials</h4>
                                                <p className="text-slate-600 font-sans leading-relaxed">
                                                    We do not connect via screen-scraping or demand your bank login passwords, PINs, or OTPs. All portfolio figures are recorded via structured CSV imports, statements, or manual entry.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex gap-4 items-start">
                                            <div className="p-2 bg-slate-100 text-slate-900 rounded-xs mt-0.5">
                                                <Database className="h-4 w-4" />
                                            </div>
                                            <div className="space-y-1">
                                                <h4 className="font-bold text-slate-900">Multi-Tenant Cryptographic UUID Isolation</h4>
                                                <p className="text-slate-600 font-sans leading-relaxed">
                                                    Every user dataset is strictly isolated at the database engine level via non-sequential UUID primary keys and scoped policies. Cross-account data leaks are architecturally impossible.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex gap-4 items-start">
                                            <div className="p-2 bg-slate-100 text-slate-900 rounded-xs mt-0.5">
                                                <FileText className="h-4 w-4" />
                                            </div>
                                            <div className="space-y-1">
                                                <h4 className="font-bold text-slate-900">Total Data Sovereignty & Portability</h4>
                                                <p className="text-slate-600 font-sans leading-relaxed">
                                                    You own your financial data. You can download complete JSON/CSV exports and printable Tax Statements anytime, or permanently purge your account with a single click.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xs space-y-2">
                                        <div className="flex items-center gap-2 text-emerald-900 font-bold font-mono text-xs uppercase tracking-wider">
                                            <Check className="h-4 w-4 text-emerald-700" />
                                            <span>Privacy Commitment</span>
                                        </div>
                                        <p className="text-xs text-emerald-800 leading-relaxed font-sans">
                                            ZoraFund is funded by software subscriptions, not data brokering. We will never sell, rent, or monetize your financial records.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-8 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="px-6 py-2.5 bg-slate-900 text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 cursor-pointer"
                                    >
                                        Understood
                                    </button>
                                </div>
                            </DialogPanel>
                        </TransitionChild>
                    </div>
                </div>
            </Dialog>
        </Transition>
    );
}
