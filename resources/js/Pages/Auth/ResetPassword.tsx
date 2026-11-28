import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export default function ResetPassword({
    token,
    email,
}: {
    token: string;
    email: string;
}) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token: token,
        email: email,
        password: '',
        password_confirmation: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('password.store'), {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Reset Password" />

            <div className="space-y-2 mb-6">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-600 block mb-1">
                    CREDENTIAL UPDATE
                </span>
                <h2 className="font-serif text-3xl font-normal text-slate-900 tracking-tight">Reset Password</h2>
                <p className="text-xs font-sans text-slate-600">Please define a new encrypted password for account access</p>
            </div>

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
                        isFocused={!email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                    />
                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                <div>
                    <InputLabel htmlFor="password" value="New Password" />
                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className="w-full mt-1"
                        autoComplete="new-password"
                        isFocused={!!email}
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder="Minimum 8 characters"
                        required
                    />
                    <InputError message={errors.password} className="mt-1.5" />
                </div>

                <div>
                    <InputLabel
                        htmlFor="password_confirmation"
                        value="Confirm New Password"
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
                    <PrimaryButton className="w-full" disabled={processing}>
                        <span>Reset Password</span>
                        <ArrowRight className="h-4 w-4 ml-2" />
                    </PrimaryButton>

                    <div className="text-center pt-2">
                        <Link
                            href={route('login')}
                            className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-600 hover:text-slate-900 uppercase transition-colors"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Return to Sign In</span>
                        </Link>
                    </div>
                </div>
            </form>
        </GuestLayout>
    );
}
