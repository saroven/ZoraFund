import PrimaryButton from '@/Components/PrimaryButton';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { MailCheck, Send, LogOut } from 'lucide-react';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing } = useForm({});

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('verification.send'));
    };

    return (
        <GuestLayout>
            <Head title="Email Verification" />

            <div className="space-y-3 mb-6">
                <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                    <MailCheck className="h-6 w-6" />
                </div>
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">Verify Email Address</h2>
                <p className="text-xs text-slate-500 leading-relaxed">
                    Thanks for signing up! Before accessing your personal wealth dashboard, please verify your email address by clicking on the link we just sent to your inbox.
                </p>
            </div>

            {status === 'verification-link-sent' && (
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 mb-4">
                    A new verification link has been sent to your email address.
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <PrimaryButton className="w-full justify-center py-3 text-xs" disabled={processing}>
                    <span>Resend Verification Email</span>
                    <Send className="h-4 w-4 ml-1.5" />
                </PrimaryButton>

                <div className="pt-2 text-center">
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="text-xs font-semibold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                    </Link>
                </div>
            </form>
        </GuestLayout>
    );
}
