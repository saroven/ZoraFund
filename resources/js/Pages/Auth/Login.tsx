import Checkbox from '@/Components/Checkbox';
import GoogleAuthButton from '@/Components/GoogleAuthButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { ArrowRight } from 'lucide-react';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword: boolean;
}) {
    const { flash } = usePage().props as { flash?: { error?: string } };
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
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-600 block mb-1">
                    AUTHENTICATION
                </span>
                <h2 className="font-serif text-3xl font-normal text-slate-900 tracking-tight">Sign In to Account</h2>
                <p className="text-xs text-slate-600 font-sans">Access your personal wealth records, accounts, and insights</p>
            </div>

            {status && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 mb-4">
                    {status}
                </div>
            )}

            {flash?.error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 mb-4">
                    {flash.error}
                </div>
            )}

            <div className="mb-5">
                <GoogleAuthButton label="Continue with Google" />
            </div>

            {/* Quick Demo Login Credentials Card (Dev Only) */}
            {(import.meta.env.DEV || (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname.endsWith('.test')))) && (
                <div className="p-3.5 rounded-xl bg-slate-100 border border-slate-200 text-xs space-y-2 mb-5">
                    <span className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider block">
                        Demo Access Credentials
                    </span>
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                        <button
                            type="button"
                            onClick={() => {
                                setData({
                                    email: 'demo@zorafund.test',
                                    password: 'password',
                                    remember: false,
                                });
                            }}
                            className="px-2.5 py-2 rounded-lg bg-slate-900 text-white font-semibold text-[11px] text-left hover:bg-slate-800 transition-colors flex flex-col cursor-pointer"
                        >
                            <span>Demo User (Pro)</span>
                            <span className="text-[9.5px] font-normal opacity-80">demo@zorafund.test</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setData({
                                    email: 'test@example.com',
                                    password: 'password',
                                    remember: false,
                                });
                            }}
                            className="px-2.5 py-2 rounded-lg bg-white border border-slate-300 text-slate-900 font-semibold text-[11px] text-left hover:bg-slate-50 transition-colors flex flex-col cursor-pointer"
                        >
                            <span>Test User (Free)</span>
                            <span className="text-[9.5px] font-normal text-slate-600">test@example.com</span>
                        </button>
                    </div>
                </div>
            )}

            <form onSubmit={submit} className="space-y-5 font-mono text-xs">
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

                <div className="flex items-center pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer">
                        <Checkbox
                            name="remember"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                        />
                        <span className="text-xs font-semibold text-slate-600 font-mono">
                            Remember this browser session
                        </span>
                    </label>
                </div>

                <div className="pt-2 space-y-4">
                    <PrimaryButton
                        className="w-full"
                        disabled={processing}
                    >
                        <span>Sign In to Dashboard</span>
                        <ArrowRight className="h-4 w-4 ml-2" />
                    </PrimaryButton>

                    <p className="text-xs text-center text-slate-600 font-sans font-normal">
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
