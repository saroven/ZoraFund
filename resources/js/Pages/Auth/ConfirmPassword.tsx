import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { ArrowLeft, Lock } from 'lucide-react';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors, reset } = useForm({
        password: '',
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('password.confirm.store'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <GuestLayout>
            <Head title="Confirm Password" />

            <div className="space-y-2 mb-6">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 block mb-1">
                    SECURITY CHECK
                </span>
                <h2 className="font-serif text-3xl font-normal text-slate-900 tracking-tight">Confirm Password</h2>
                <p className="text-xs text-slate-600 font-sans mt-1.5 leading-relaxed">
                    This is a protected area of your wealth portal. Please confirm your password to proceed.
                </p>
            </div>

            <form onSubmit={submit} className="space-y-5 font-mono text-xs">
                <div>
                    <InputLabel htmlFor="password" value="Password" />
                    <TextInput
                        id="password"
                        type="password"
                        name="password"
                        value={data.password}
                        className="w-full mt-1"
                        isFocused={true}
                        onChange={(e) => setData('password', e.target.value)}
                        placeholder="••••••••••••"
                        required
                    />
                    <InputError message={errors.password} className="mt-1.5" />
                </div>

                <div className="pt-2 space-y-4">
                    <PrimaryButton className="w-full" disabled={processing}>
                        <span>Confirm Access</span>
                        <Lock className="h-3.5 w-3.5 ml-2" />
                    </PrimaryButton>

                    <div className="text-center pt-2">
                        <Link
                            href={route('dashboard')}
                            className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-600 hover:text-slate-900 uppercase transition-colors"
                        >
                            <ArrowLeft className="h-3.5 w-3.5" />
                            <span>Cancel & Return to Dashboard</span>
                        </Link>
                    </div>
                </div>
            </form>
        </GuestLayout>
    );
}
