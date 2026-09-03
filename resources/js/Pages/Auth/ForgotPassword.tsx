import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { Mail, ArrowLeft, Send } from 'lucide-react';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.email'));
    };

    return (
        <GuestLayout>
            <Head title="Forgot Password" />

            <div className="space-y-2 mb-6">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Reset Your Password</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                    Enter your registered email address and we'll send you an encrypted password reset link.
                </p>
            </div>

            {status && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 mb-4">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-5">
                <div>
                    <InputLabel htmlFor="email" value="Email Address" />
                    <div className="relative mt-1">
                        <TextInput
                            id="email"
                            type="email"
                            name="email"
                            value={data.email}
                            className="w-full pl-9"
                            isFocused={true}
                            onChange={(e) => setData('email', e.target.value)}
                            placeholder="name@example.com"
                            required
                        />
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                    </div>
                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                <div className="pt-2 space-y-4">
                    <PrimaryButton className="w-full justify-center py-3 text-xs" disabled={processing}>
                        <span>Send Reset Link</span>
                        <Send className="h-4 w-4 ml-1.5" />
                    </PrimaryButton>

                    <div className="text-center pt-2">
                        <Link
                            href={route('login')}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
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
