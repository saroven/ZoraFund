import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { ArrowLeft, Send } from 'lucide-react';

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
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 block mb-1">
                    RECOVERY
                </span>
                <h2 className="font-serif text-3xl font-normal text-slate-900 tracking-tight">Forgot Password</h2>
                <p className="text-xs font-sans text-slate-600 leading-relaxed">
                    Enter your registered email address to receive an encrypted recovery authorization link.
                </p>
            </div>

            {status && (
                <div className="p-3 bg-emerald-50 border border-emerald-300 text-xs font-mono font-semibold text-emerald-800 mb-4">
                    {status}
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
                        isFocused={true}
                        onChange={(e) => setData('email', e.target.value)}
                        placeholder="name@example.com"
                        required
                    />
                    <InputError message={errors.email} className="mt-1.5" />
                </div>

                <div className="pt-2 space-y-4">
                    <PrimaryButton className="w-full" disabled={processing}>
                        <span>Send Recovery Link</span>
                        <Send className="h-4 w-4 ml-2" />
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
