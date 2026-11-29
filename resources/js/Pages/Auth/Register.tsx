import GoogleAuthButton from '@/Components/GoogleAuthButton';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { ArrowRight, Lock } from 'lucide-react';

export default function Register() {
    const { system_settings } = usePage().props as any;
    const isRegistrationDisabled = system_settings?.allow_registration === false;

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (isRegistrationDisabled) return;

        post(route('register'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Create Account" />

            <div className="space-y-2 mb-6">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-600 block mb-1">
                    REGISTRATION
                </span>
                <h2 className="font-serif text-3xl font-normal text-slate-900 tracking-tight">Create Wealth Account</h2>
                <p className="text-xs text-slate-600 font-sans">Start consolidating accounts, net worth, and spending insights</p>
            </div>

            {isRegistrationDisabled && (
                <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1">
                    <div className="font-semibold uppercase tracking-wider flex items-center gap-1.5">
                        <Lock className="h-4 w-4 text-amber-700" /> Registrations Closed
                    </div>
                    <p className="font-sans font-normal text-amber-800">
                        New account registrations are currently disabled by the system administrator. If you already have an account, please sign in below.
                    </p>
                </div>
            )}

            <div className="mb-5">
                <GoogleAuthButton
                    label="Sign up with Google"
                    disabled={isRegistrationDisabled}
                />
            </div>

            <form onSubmit={submit} className="space-y-5 text-xs">
                <div>
                    <InputLabel htmlFor="name" value="Full Name" />
                    <TextInput
                        id="name"
                        name="name"
                        value={data.name}
                        className="w-full mt-1"
                        autoComplete="name"
                        isFocused={true}
                        onChange={(e) => setData('name', e.target.value)}
                        placeholder="John Doe"
                        required
                    />
                    <InputError message={errors.name} className="mt-1.5" />
                </div>

                <div>
                    <InputLabel htmlFor="email" value="Email Address" />
                    <TextInput
                        id="email"
                        type="email"
                        name="email"
                        value={data.email}
                        className="w-full mt-1"
                        autoComplete="username"
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="name@example.com"
                        required
                    />
                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                <div>
                    <InputLabel htmlFor="password" value="Password" />
                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className="w-full mt-1"
                        autoComplete="new-password"
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder="Minimum 8 characters"
                        required
                    />
                    <InputError message={errors.password} className="mt-1.5" />
                </div>

                <div>
                    <InputLabel
                        htmlFor="password_confirmation"
                        value="Confirm Password"
                    />
                    <TextInput
                        id="password_confirmation"
                        type="password"
                        name="password_confirmation"
                        value={data.password_confirmation}
                        className="w-full mt-1"
                        autoComplete="new-password"
                        onChange={(e) =>
                            setData('password_confirmation', e.target.value)
                        }
                        placeholder="Re-enter password"
                        required
                    />
                    <InputError
                        message={errors.password_confirmation}
                        className="mt-1.5"
                    />
                </div>

                <div className="pt-2 space-y-4">
                    <PrimaryButton
                        className="w-full"
                        disabled={processing || isRegistrationDisabled}
                    >
                        <span>Create Account</span>
                        <ArrowRight className="h-4 w-4 ml-2" />
                    </PrimaryButton>

                    <p className="text-xs text-center text-slate-600 font-sans font-normal">
                        Already registered?{' '}
                        <Link href={route('login')} className="font-bold text-slate-900 hover:underline">
                            Sign in to your account
                        </Link>
                    </p>
                </div>
            </form>
        </GuestLayout>
    );
}
