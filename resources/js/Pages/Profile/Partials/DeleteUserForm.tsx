import DangerButton from '@/Components/DangerButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import SecondaryButton from '@/Components/SecondaryButton';
import TextInput from '@/Components/TextInput';
import { useForm } from '@inertiajs/react';
import { FormEventHandler, useRef, useState } from 'react';
import { AlertTriangle, Lock, X } from 'lucide-react';

export default function DeleteUserForm({
    className = '',
}: {
    className?: string;
}) {
    const [confirmingUserDeletion, setConfirmingUserDeletion] = useState(false);
    const passwordInput = useRef<HTMLInputElement>(null);

    const {
        data,
        setData,
        delete: destroy,
        processing,
        reset,
        errors,
        clearErrors,
    } = useForm({
        password: '',
    });

    const confirmUserDeletion = () => {
        setConfirmingUserDeletion(true);
    };

    const deleteUser: FormEventHandler = (e) => {
        e.preventDefault();

        destroy(route('profile.destroy'), {
            preserveScroll: true,
            onSuccess: () => closeModal(),
            onError: () => passwordInput.current?.focus(),
            onFinish: () => reset(),
        });
    };

    const closeModal = () => {
        setConfirmingUserDeletion(false);
        clearErrors();
        reset();
    };

    return (
        <section className={`space-y-6 ${className}`}>
            <header className="mb-4">
                <div className="flex items-center gap-2 text-rose-600 mb-1">
                    <AlertTriangle className="h-5 w-5" />
                    <h3 className="text-lg font-bold text-slate-900 tracking-tight">
                        Delete Personal Account
                    </h3>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">
                    Once your account is deleted, all of its stored financial records, account balances, transactions, and historical wealth snapshots will be permanently removed.
                </p>
            </header>

            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 space-y-3">
                <p className="text-xs font-semibold text-rose-900">
                    Warning: Account deletion is irreversible.
                </p>
                <DangerButton onClick={confirmUserDeletion}>
                    Delete Account
                </DangerButton>
            </div>

            <Modal show={confirmingUserDeletion} onClose={closeModal} maxWidth="lg">
                <form onSubmit={deleteUser} className="p-6 sm:p-8 space-y-6">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                        <div className="flex items-center gap-2 text-rose-600">
                            <AlertTriangle className="h-5 w-5" />
                            <h2 className="text-base font-bold text-slate-900 tracking-tight">
                                Confirm Account Deletion
                            </h2>
                        </div>
                        <button type="button" onClick={closeModal} className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors">
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                        Please enter your account password to confirm permanent deletion of your Personal Wealth Management profile.
                    </p>

                    <div>
                        <InputLabel
                            htmlFor="password"
                            value="Account Password"
                        />
                        <div className="relative mt-1">
                            <TextInput
                                id="password"
                                type="password"
                                name="password"
                                ref={passwordInput}
                                value={data.password}
                                onChange={(e) =>
                                    setData('password', e.target.value)
                                }
                                className="w-full pl-9"
                                isFocused
                                placeholder="Enter password to confirm"
                            />
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                        </div>
                        <InputError
                            message={errors.password}
                            className="mt-1.5"
                        />
                    </div>

                    <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                        <SecondaryButton onClick={closeModal} type="button">
                            Cancel
                        </SecondaryButton>
                        <DangerButton disabled={processing}>
                            Permanently Delete Account
                        </DangerButton>
                    </div>
                </form>
            </Modal>
        </section>
    );
}
