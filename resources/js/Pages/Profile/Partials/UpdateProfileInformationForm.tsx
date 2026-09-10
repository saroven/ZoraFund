import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Transition } from '@headlessui/react';
import { Link, useForm, usePage } from '@inertiajs/react';
import { FormEventHandler } from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}: {
    mustVerifyEmail: boolean;
    status?: string;
    className?: string;
}) {
    const user = usePage().props.auth.user;

    const { data, setData, patch, errors, processing, recentlySuccessful } =
        useForm({
            name: user.name,
            email: user.email,
            currency: user.currency || 'BDT',
            timezone: user.timezone || 'Asia/Dhaka',
            locale: user.locale || 'en',
        });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        patch(route('profile.update'));
    };

    return (
        <section className={className}>
            <header className="mb-6 pb-4 border-b border-slate-200">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">IDENTITY & PREFERENCES</span>
                <h3 className="font-serif text-2xl font-bold text-slate-900 tracking-tight">
                    Profile Information
                </h3>
                <p className="mt-0.5 text-xs font-sans text-slate-600">
                    Update your account details, personal name, email address, primary currency, and localization settings.
                </p>
            </header>

            <form onSubmit={submit} className="space-y-5 font-mono text-xs">
                <div>
                    <InputLabel htmlFor="name" value="Full Name" />
                    <TextInput
                        id="name"
                        className="w-full mt-1"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        autoComplete="name"
                    />
                    <InputError className="mt-1.5" message={errors.name} />
                </div>

                <div>
                    <InputLabel htmlFor="email" value="Email Address" />
                    <TextInput
                        id="email"
                        type="email"
                        className="w-full mt-1"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                        autoComplete="username"
                    />
                    <InputError className="mt-1.5" message={errors.email} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <InputLabel htmlFor="currency" value="Primary Ledger Currency" />
                        <select
                            id="currency"
                            className="form-select w-full mt-1"
                            value={data.currency}
                            onChange={(e) => setData('currency', e.target.value)}
                        >
                            <option value="BDT">BDT (৳) - Bangladeshi Taka</option>
                            <option value="USD">USD ($) - US Dollar</option>
                            <option value="EUR">EUR (€) - Euro</option>
                            <option value="GBP">GBP (£) - British Pound</option>
                            <option value="INR">INR (₹) - Indian Rupee</option>
                            <option value="SGD">SGD (S$) - Singapore Dollar</option>
                            <option value="AED">AED (AED) - UAE Dirham</option>
                            <option value="CAD">CAD (C$) - Canadian Dollar</option>
                            <option value="AUD">AUD (A$) - Australian Dollar</option>
                            <option value="JPY">JPY (¥) - Japanese Yen</option>
                            <option value="MYR">MYR (RM) - Malaysian Ringgit</option>
                            <option value="SAR">SAR (SR) - Saudi Riyal</option>
                        </select>
                        <InputError className="mt-1.5" message={errors.currency} />
                    </div>

                    <div>
                        <InputLabel htmlFor="timezone" value="Timezone" />
                        <select
                            id="timezone"
                            className="form-select w-full mt-1"
                            value={data.timezone}
                            onChange={(e) => setData('timezone', e.target.value)}
                        >
                            <option value="Asia/Dhaka">Asia/Dhaka (GMT+6)</option>
                            <option value="UTC">UTC (GMT+0)</option>
                            <option value="America/New_York">America/New_York (EST/EDT)</option>
                            <option value="America/Los_Angeles">America/Los_Angeles (PST/PDT)</option>
                            <option value="Europe/London">Europe/London (GMT/BST)</option>
                            <option value="Europe/Paris">Europe/Paris (CET/CEST)</option>
                            <option value="Asia/Dubai">Asia/Dubai (GMT+4)</option>
                            <option value="Asia/Kolkata">Asia/Kolkata (GMT+5:30)</option>
                            <option value="Asia/Singapore">Asia/Singapore (GMT+8)</option>
                            <option value="Asia/Tokyo">Asia/Tokyo (GMT+9)</option>
                            <option value="Australia/Sydney">Australia/Sydney (AEST/AEDT)</option>
                        </select>
                        <InputError className="mt-1.5" message={errors.timezone} />
                    </div>
                </div>

                {mustVerifyEmail && user.email_verified_at === null && (
                    <div className="p-4 border border-amber-300 bg-amber-50 text-amber-900">
                        <p className="text-xs">
                            Your email address is currently unverified.
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="ml-1 text-xs font-bold underline hover:text-amber-950"
                            >
                                Click here to resend verification email.
                            </Link>
                        </p>

                        {status === 'verification-link-sent' && (
                            <div className="mt-2 text-xs font-bold text-emerald-800 flex items-center gap-1.5">
                                <CheckCircle2 className="h-4 w-4" />
                                <span>A new verification link has been sent to your email.</span>
                            </div>
                        )}
                    </div>
                )}

                <div className="pt-4 border-t border-slate-200 flex items-center gap-4">
                    <PrimaryButton disabled={processing}>
                        Save Profile
                    </PrimaryButton>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="text-xs font-bold text-emerald-800 flex items-center gap-1">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Changes saved successfully</span>
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
