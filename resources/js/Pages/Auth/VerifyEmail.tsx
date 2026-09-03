import PrimaryButton from '@/Components/PrimaryButton';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { Send, LogOut } from 'lucide-react';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing } = useForm({});

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('verification.send'));
    };

    return (
        <GuestLayout>
            <Head title="Email Verification" />

            <div className="space-y-2 mb-6">
                <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-slate-400 block mb-1">
                    AUTHENTICATION
                </span>
                <h2 className="font-serif text-3xl font-normal text-slate-900 tracking-tight">Verify Email Address</h2>
                <p className="text-xs text-slate-600 font-sans mt-1.5 leading-relaxed">
                    Before accessing your personal wealth dashboard, please verify your email address by clicking on the link sent to your inbox.
                </p>
            </div>

            {status === 'verification-link-sent' && (
                <div className="p-3 border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-mono font-semibold mb-4">
                    A new verification link has been sent to your email address.
                </div>
            )}

            <form onSubmit={submit} className="space-y-4 font-mono text-xs">
                <PrimaryButton className="w-full justify-center py-3.5 text-xs font-mono font-bold uppercase tracking-wider" disabled={processing}>
                    <span>Resend Verification Link</span>
                    <Send className="h-4 w-4 ml-2" />
                </PrimaryButton>

                <div className="pt-2 text-center">
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="text-xs font-bold text-slate-500 hover:text-slate-900 uppercase inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
