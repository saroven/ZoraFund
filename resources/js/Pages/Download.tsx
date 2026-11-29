import { Head, Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import {
    Smartphone,
    MonitorDown,
    CheckCircle2,
    ExternalLink,
    ShieldCheck,
    ArrowRight,
} from 'lucide-react';
import Navbar from '@/Pages/Landing/Navbar';
import Footer from '@/Pages/Landing/Footer';
import SecurityModal from '@/Components/SecurityModal';
import PwaInstallButton from '@/Components/PwaInstallButton';
import type { PageProps } from '@/types';

const APK_DOWNLOAD_URL = 'https://github.com/saroven/ZoraFund/releases/latest/download/zorafund.apk';
const RELEASES_URL = 'https://github.com/saroven/ZoraFund/releases';

export default function Download() {
    const { auth } = usePage<PageProps>().props;
    const [securityModalOpen, setSecurityModalOpen] = useState(false);

    return (
        <div className="min-h-screen bg-background text-slate-900 flex flex-col font-sans antialiased">
            <Head title="Download ZoraFund — Android & Web App" />

            <Navbar auth={auth} />

            <main className="flex-1 py-16 sm:py-24">
                <div className="max-w-5xl mx-auto px-6 lg:px-12 space-y-12">
                    {/* Header */}
                    <div className="max-w-2xl space-y-4">
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                            APPS &amp; DOWNLOADS
                        </span>
                        <h1 className="font-serif text-4xl sm:text-5xl font-normal text-slate-900 tracking-tight leading-tight">
                            ZoraFund on every device.
                        </h1>
                        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                            Install the native Android app for offline-first wealth tracking, or install the Web App directly from your browser on desktop, Android, or iOS.
                        </p>
                    </div>

                    {/* Download Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Android APK Card */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-2xs">
                            <div className="space-y-4">
                                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
                                    <Smartphone className="h-5 w-5" />
                                </div>
                                <div>
                                    <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-emerald-700 block">
                                        NATIVE MOBILE
                                    </span>
                                    <h2 className="font-serif text-2xl font-normal text-slate-900 mt-1">
                                        Android App (.apk)
                                    </h2>
                                </div>
                                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                    Offline SQLite ledger, instant biometric lock, receipt camera capture, and Google Sign-In synced with your ZoraFund account.
                                </p>

                                <ul className="space-y-2 text-xs text-slate-600 pt-1">
                                    <li className="flex items-center gap-2">
                                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                        <span>Works offline with automatic delta sync</span>
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                        <span>Signed release build from GitHub Releases</span>
                                    </li>
                                </ul>
                            </div>

                            <div className="space-y-3 pt-2 border-t border-slate-100">
                                <a
                                    href={APK_DOWNLOAD_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-editorial-primary w-full justify-center"
                                >
                                    <Smartphone className="h-4 w-4" />
                                    <span>Download Latest APK</span>
                                </a>
                                <a
                                    href={RELEASES_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-mono text-slate-500 hover:text-slate-900 transition-colors py-1"
                                >
                                    <span>View release notes on GitHub</span>
                                    <ExternalLink className="h-3 w-3" />
                                </a>
                            </div>
                        </div>

                        {/* Web App (PWA) Card */}
                        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between space-y-6 shadow-2xs">
                            <div className="space-y-4">
                                <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-slate-50 text-slate-900">
                                    <MonitorDown className="h-5 w-5" />
                                </div>
                                <div>
                                    <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-slate-500 block">
                                        DESKTOP, ANDROID &amp; iOS
                                    </span>
                                    <h2 className="font-serif text-2xl font-normal text-slate-900 mt-1">
                                        Installable Web App (PWA)
                                    </h2>
                                </div>
                                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                                    Launch ZoraFund in a standalone app window with zero app-store downloads and automatic updates.
                                </p>

                                <ul className="space-y-2 text-xs text-slate-600 pt-1">
                                    <li className="flex items-center gap-2">
                                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                        <span>Supported on Chrome, Edge, and iOS Safari</span>
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                        <span>Full dashboard, reports, and Google Sign-In</span>
                                    </li>
                                </ul>
                            </div>

                            <div className="space-y-3 pt-2 border-t border-slate-100">
                                <PwaInstallButton variant="primary" className="w-full justify-center" />
                                <Link
                                    href={auth?.user ? route('dashboard') : route('login')}
                                    className="inline-flex items-center justify-center gap-1.5 w-full text-xs font-mono text-slate-500 hover:text-slate-900 transition-colors py-1"
                                >
                                    <span>{auth?.user ? 'Open Dashboard' : 'Sign in on Web'}</span>
                                    <ArrowRight className="h-3 w-3" />
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* Security Note */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
                            <div className="text-xs text-slate-600 space-y-0.5">
                                <p className="font-semibold text-slate-900">Android Installation Tip</p>
                                <p>
                                    When installing an `.apk` outside Google Play, Android may ask you to allow installs from your browser once.
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setSecurityModalOpen(true)}
                            className="text-xs font-mono font-bold text-slate-900 hover:underline shrink-0 cursor-pointer"
                        >
                            Security &amp; Privacy
                        </button>
                    </div>
                </div>
            </main>

            <Footer onOpenSecurityModal={() => setSecurityModalOpen(true)} />

            <SecurityModal
                isOpen={securityModalOpen}
                onClose={() => setSecurityModalOpen(false)}
            />
        </div>
    );
}
