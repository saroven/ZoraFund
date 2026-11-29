import DangerButton from '@/Components/DangerButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import SecondaryButton from '@/Components/SecondaryButton';
import TextInput from '@/Components/TextInput';
import { useForm, usePage } from '@inertiajs/react';
import { FormEventHandler, useRef, useState } from 'react';
import { X } from 'lucide-react';
import type { PageProps } from '@/types';

export default function DeleteUserForm({
    className = '',
}: {
    className?: string;
}) {
    const { auth } = usePage<PageProps>().props;
    const hasPassword = auth.user?.has_password ?? true;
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
        confirmation: '',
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
            <header className="mb-4 pb-4 border-b border-rose-200">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-rose-700 block">DESTRUCTIVE ACTION</span>
                <h3 className="font-serif text-2xl font-bold text-slate-900 tracking-tight">
                    Delete Personal Account
                </h3>
                <p className="text-xs font-sans text-slate-600 leading-relaxed mt-1">
                    Once your account is deleted, all stored financial records, account balances, transactions, and historical wealth snapshots will be permanently removed.
                </p>
            </header>

            <div className="p-5 border border-rose-300 bg-rose-50 space-y-4 font-mono text-xs">
                <p className="font-bold text-rose-900">
                    WARNING: Account deletion is permanent and irreversible.
                </p>
                <DangerButton onClick={confirmUserDeletion}>
                    Delete Account
                </DangerButton>
            </div>

            <Modal show={confirmingUserDeletion} onClose={closeModal} maxWidth="lg">
                <form onSubmit={deleteUser} className="p-5 sm:p-8 space-y-6 bg-white font-sans">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div>
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-rose-700 block">DELETION CONFIRMATION</span>
                            <h2 className="font-serif text-2xl font-bold text-slate-900">
                                Confirm Account Deletion
                            </h2>
                        </div>
                        <button type="button" onClick={closeModal} aria-label="Close modal" className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 cursor-pointer">
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <p className="text-xs font-sans text-slate-600 leading-relaxed">
                        {hasPassword
                            ? 'Please enter your account password to confirm permanent deletion of your Personal Wealth Management profile.'
                            : 'Type DELETE below to confirm permanent deletion of your Personal Wealth Management profile.'}
                    </p>

                    {hasPassword ? (
                        <div className="font-mono text-xs">
                            <InputLabel
                                htmlFor="password"
                                value="Account Password"
                            />
                            <TextInput
                                id="password"
                                type="password"
                                name="password"
                                ref={passwordInput}
                                value={data.password}
                                onChange={(e) =>
                                    setData('password', e.target.value)
                                }
                                className="w-full mt-1"
                                isFocused
                                placeholder="Enter password to confirm"
                            />
                            <InputError
                                message={errors.password}
                                className="mt-1.5"
                            />
                        </div>
                    ) : (
                        <div className="font-mono text-xs">
                            <InputLabel
                                htmlFor="confirmation"
                                value="Type DELETE to confirm"
                            />
                            <TextInput
                                id="confirmation"
                                type="text"
                                name="confirmation"
                                ref={passwordInput}
                                value={data.confirmation}
                                onChange={(e) =>
                                    setData('confirmation', e.target.value)
                                }
                                className="w-full mt-1"
                                isFocused
                                placeholder="DELETE"
                            />
                            <InputError
                                message={errors.confirmation}
                                className="mt-1.5"
                            />
                        </div>
                    )}

                    <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-end gap-3 font-mono text-xs">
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
