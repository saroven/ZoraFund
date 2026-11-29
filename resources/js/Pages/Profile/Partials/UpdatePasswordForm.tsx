import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Transition } from '@headlessui/react';
import { useForm, usePage } from '@inertiajs/react';
import { FormEventHandler, useRef } from 'react';
import { Lock, KeyRound, CheckCircle2 } from 'lucide-react';
import type { PageProps } from '@/types';

export default function UpdatePasswordForm({
    className = '',
}: {
    className?: string;
}) {
    const { auth } = usePage<PageProps>().props;
    const hasPassword = auth.user?.has_password ?? true;
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);

    const {
        data,
        setData,
        errors,
        put,
        reset,
        processing,
        recentlySuccessful,
    } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const updatePassword: FormEventHandler = (e) => {
        e.preventDefault();

        put(route('password.update'), {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: (errors) => {
                if (errors.password) {
                    reset('password', 'password_confirmation');
                    passwordInput.current?.focus();
                }

                if (errors.current_password) {
                    reset('current_password');
                    currentPasswordInput.current?.focus();
                }
            },
        });
    };

    return (
        <section className={className}>
            <header className="mb-6 pb-4 border-b border-slate-200">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">CREDENTIALS</span>
                <h3 className="font-serif text-2xl font-bold text-slate-900 tracking-tight">
                    {hasPassword ? 'Update Password' : 'Set Account Password'}
                </h3>
                <p className="mt-0.5 text-xs font-sans text-slate-600">
                    {hasPassword
                        ? 'Ensure your account is using a strong, unique password to protect your wealth records.'
                        : 'Your account was created with Google. Set a password if you also want to sign in with email and password.'}
                </p>
            </header>

            <form onSubmit={updatePassword} className="space-y-5 font-mono text-xs">
                {hasPassword && (
                    <div>
                        <InputLabel
                            htmlFor="current_password"
                            value="Current Password"
                        />
                        <div className="relative">
                            <TextInput
                                id="current_password"
                                ref={currentPasswordInput}
                                value={data.current_password}
                                onChange={(e) =>
                                    setData('current_password', e.target.value)
                                }
                                type="password"
                                className="w-full pl-9"
                                autoComplete="current-password"
                            />
                            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                        </div>
                        <InputError
                            message={errors.current_password}
                            className="mt-1.5"
                        />
                    </div>
                )}

                <div>
                    <InputLabel htmlFor="password" value="New Password" />
                    <div className="relative">
                        <TextInput
                            id="password"
                            ref={passwordInput}
                            value={data.password}
                            onChange={(e) => setData('password', e.target.value)}
                            type="password"
                            className="w-full pl-9"
                            autoComplete="new-password"
                        />
                        <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    </div>
                    <InputError message={errors.password} className="mt-1.5" />
                </div>

                <div>
                    <InputLabel
                        htmlFor="password_confirmation"
                        value="Confirm Password"
                    />
                    <div className="relative">
                        <TextInput
                            id="password_confirmation"
                            value={data.password_confirmation}
                            onChange={(e) =>
                                setData('password_confirmation', e.target.value)
                            }
                            type="password"
                            className="w-full pl-9"
                            autoComplete="new-password"
                        />
                        <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    </div>
                    <InputError
                        message={errors.password_confirmation}
                        className="mt-1.5"
                    />
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center gap-4">
                    <PrimaryButton disabled={processing}>
                        Update Password
                    </PrimaryButton>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Password updated successfully</span>
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
