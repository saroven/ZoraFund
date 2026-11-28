import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import GuestLayout from '@/Layouts/GuestLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { Send, LogOut, MailCheck, ShieldCheck, KeyRound, ExternalLink } from 'lucide-react';

export default function VerifyEmail({ status }: { status?: string }) {
    const resendForm = useForm({});
    const otpForm = useForm({
        code: '',
    });

    const submitResend: FormEventHandler = (e) => {
        e.preventDefault();
        resendForm.post(route('verification.send'));
    };

    const submitOtp: FormEventHandler = (e) => {
        e.preventDefault();
        otpForm.post(route('verification.otp'));
    };

    return (
        <GuestLayout>
            <Head title="Verify Email" />

            <div className="space-y-3 mb-6">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-50 border border-emerald-300 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-800">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    <span>AUTHENTICATION AUDIT</span>
                </div>
                <h2 className="font-serif text-3xl font-normal text-slate-900 tracking-tight">Verify Email Address</h2>
                <p className="text-xs text-slate-600 leading-relaxed font-sans">
                    Verify your account using either your <strong>6-digit OTP code</strong> or by clicking the <strong>email link</strong> sent to your inbox.
                </p>
            </div>

            {status === 'verification-link-sent' && (
                <div className="p-3 bg-emerald-50 border border-emerald-300 text-xs font-mono font-semibold text-emerald-800 mb-5 flex items-center gap-2">
                    <MailCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>A new verification link and 6-digit OTP code have been sent to your email.</span>
                </div>
            )}

            {/* Option 1: Enter 6-Digit OTP */}
            <div className="p-4 bg-slate-50 border border-slate-200 mb-6 space-y-3">
                <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-emerald-700 shrink-0" />
                    <span className="font-mono font-bold text-slate-900 text-xs uppercase tracking-wide">
                        Option 1: Enter 6-Digit OTP Code
                    </span>
                </div>

                <form onSubmit={submitOtp} className="space-y-3 font-mono text-xs">
                    <div>
                        <InputLabel htmlFor="code" value="Verification Code" className="sr-only" />
                        <TextInput
                            id="code"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            name="code"
                            value={otpForm.data.code}
                            className="mt-1 block w-full text-center text-lg tracking-[0.4em] font-mono uppercase"
                            placeholder="123456"
                            maxLength={6}
                            onChange={(e) => otpForm.setData('code', e.target.value.replace(/[^0-9]/g, ''))}
                            required
                        />
                        <InputError message={otpForm.errors.code} className="mt-1" />
                    </div>

                    <PrimaryButton className="w-full justify-center" disabled={otpForm.processing || otpForm.data.code.length !== 6}>
                        <span>Verify With OTP</span>
                    </PrimaryButton>
                </form>
            </div>

            {/* Option 2: Email Link */}
            <div className="p-4 bg-slate-50 border border-slate-200 mb-6 space-y-3">
                <div className="flex items-center gap-2">
                    <ExternalLink className="h-4 w-4 text-emerald-700 shrink-0" />
                    <span className="font-mono font-bold text-slate-900 text-xs uppercase tracking-wide">
                        Option 2: Click Email Verification Link
                    </span>
                </div>
                <p className="text-[11px] text-slate-600 font-sans leading-relaxed">
                    Check your email inbox and click the verification link. Once clicked, your browser or mobile app will be verified immediately.
                </p>

                <form onSubmit={submitResend} className="pt-1">
                    <button
                        type="submit"
                        disabled={resendForm.processing}
                        className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-700 hover:text-slate-900 underline underline-offset-4 uppercase transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <Send className="h-3.5 w-3.5" />
                        <span>{resendForm.processing ? 'Sending...' : 'Resend Email Link & OTP'}</span>
                    </button>
                </form>
            </div>

            <div className="text-center pt-1">
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-600 hover:text-slate-900 uppercase transition-colors cursor-pointer"
                >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                </Link>
            </div>
        </GuestLayout>
    );
}
