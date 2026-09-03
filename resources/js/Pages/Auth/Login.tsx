import Checkbox from '@/Components/Checkbox';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { ArrowRight } from 'lucide-react';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false as boolean,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Sign In" />

            <div className="space-y-2 mb-6">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 block">
                    AUTHENTICATION
                </span>
                <h2 className="font-serif text-3xl font-normal text-slate-900 tracking-tight">Sign In to Account</h2>
                <p className="text-xs text-slate-600">Access your personal wealth records, accounts, and insights</p>
            </div>

            {status && (
                <div className="p-3 bg-emerald-50 border border-emerald-300 text-xs font-mono font-semibold text-emerald-800 mb-4">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <InputLabel htmlFor="email" value="Email Address" />
                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="w-full mt-1"
                        autoComplete="username"
                        isFocused={true}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="name@example.com"
                        required
                    />
                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                <div>
                    <div className="flex items-center justify-between">
                        <InputLabel htmlFor="password" value="Password" />
                        {canResetPassword && (
                            <Link
                                href={route('password.request')}
                                className="text-xs font-semibold text-slate-600 hover:text-slate-900 hover:underline font-mono"
                            >
                                Forgot password?
                            </Link>
                        )}
                    </div>
                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className="w-full mt-1"
                        autoComplete="current-password"
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder="••••••••••••"
                        required
                    />
                    <InputError message={errors.password} className="mt-1.5" />
                </div>

                <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                        <Checkbox
                            name="remember"
                            checked={data.remember}
                            onChange={(e) =>
                                setData(
                                    'remember',
                                    (e.target.checked || false) as false,
                                )
                            }
                        />
                        <span className="text-xs font-semibold text-slate-600 font-mono">
                            Remember this browser session
                        </span>
                    </label>
                </div>

                <div className="pt-2 space-y-4">
                    <button
                        type="submit"
                        className="w-full py-3.5 px-6 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs uppercase tracking-wider transition-colors inline-flex items-center justify-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 cursor-pointer"
                        disabled={processing}
                    >
                        <span>Sign In to Dashboard</span>
                        <ArrowRight className="h-4 w-4" />
                    </button>

                    <p className="text-xs text-center text-slate-600 font-normal">
                        Don't have an account yet?{' '}
                        <Link href={route('register')} className="font-bold text-slate-900 hover:underline">
                            Register new account
                        </Link>
                    </p>
                </div>
            </form>
        </GuestLayout>
    );
}
