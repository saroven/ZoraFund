import React from 'react';
import { Head, Link } from '@inertiajs/react';
import ApplicationLogo from '@/Components/ApplicationLogo';
import { ShieldCheck, Wrench, ArrowRight, Lock, Activity, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';

interface Props {
    message?: string;
    status?: string;
}

export default function Maintenance({ message, status }: Props) {
    return (
        <div className="min-h-screen bg-background text-slate-900 flex flex-col lg:flex-row font-sans antialiased">
            <Head title="System Maintenance — Personal Wealth Manager" />

            {/* Mobile Header Bar (Visible on mobile/tablet) */}
            <div className="lg:hidden bg-slate-900 text-white p-6 flex items-center justify-between border-b border-slate-800">
                <ApplicationLogo theme="light" size="md" showSubtitle={true} />
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-mono font-bold">
                    <Wrench className="h-3 w-3 animate-spin" />
                    <span>MAINTENANCE MODE</span>
                </div>
            </div>

            {/* Left Column: Dark Editorial Panel (Desktop) */}
            <div className="hidden lg:flex lg:w-5/12 bg-slate-900 text-white p-12 lg:p-16 flex-col justify-between border-r border-slate-800 relative overflow-hidden">
                {/* Background Grid Accent */}
                <div className="absolute inset-0 opacity-5 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

                {/* Desktop Brand Header */}
                <div className="flex items-center justify-between relative z-10">
                    <ApplicationLogo theme="light" size="xl" showSubtitle={true} />
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold uppercase tracking-wider">
                        <span className="h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
                        <span>Maintenance Window</span>
                    </div>
                </div>

                {/* Center Content */}
                <div className="my-12 space-y-8 max-w-md relative z-10">
                    <div className="space-y-4">
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 block">
                            INFRASTRUCTURE GOVERNANCE
                        </span>
                        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-normal text-white leading-tight">
                            Platform upgrade in progress.<br />
                            <span className="italic text-slate-300">Vaults remain 100% secure.</span>
                        </h1>
                        <p className="text-sm text-slate-400 leading-relaxed font-normal">
                            Our engineering team is executing routine core maintenance to enhance encryption performance and ledger response times.
                        </p>
                    </div>

                    {/* Operational Telemetry Card */}
                    <div className="border border-slate-800 p-6 bg-slate-950 space-y-4 font-mono text-xs">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <span className="text-slate-400 uppercase tracking-wider text-[10px]">LEDGER PROTECTION</span>
                            <span className="text-emerald-400 font-bold flex items-center gap-1">
                                <ShieldCheck className="h-3.5 w-3.5" /> SECURE
                            </span>
                        </div>

                        <div className="space-y-2.5">
                            <div className="flex justify-between">
                                <span className="text-slate-500">Database Engine:</span>
                                <span className="text-white font-bold">Encrypted & Isolated</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Transaction Queue:</span>
                                <span className="text-amber-400 font-bold">Paused for Sync</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-slate-500">Admin Control Center:</span>
                                <span className="text-emerald-400 font-bold">ONLINE</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Footer Credits */}
                <div className="text-xs font-mono text-slate-500 flex items-center justify-between border-t border-slate-800 pt-6 relative z-10">
                    <span>&copy; {new Date().getFullYear()} Personal Wealth Manager</span>
                    <span className="text-emerald-400 font-bold">SYSTEM GOVERNANCE</span>
                </div>
            </div>

            {/* Right Column: Interactive Editorial Maintenance Notice */}
            <div className="flex-1 flex items-center justify-center p-6 sm:p-12 lg:p-16">
                <div className="w-full max-w-lg bg-white border-2 border-slate-900 p-8 sm:p-12 space-y-8 shadow-[4px_4px_0px_0px_rgba(15,23,42,1)]">
                    {/* Header Icon + Title */}
                    <div className="space-y-4 text-center sm:text-left">
                        <div className="inline-flex items-center justify-center h-14 w-14 bg-amber-50 border-2 border-slate-900 text-amber-800">
                            <Wrench className="h-7 w-7 animate-bounce" />
                        </div>

                        <div>
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block mb-1">
                                SCHEDULED UPGRADE ACTIVE
                            </span>
                            <h2 className="font-serif text-3xl font-bold text-slate-900 tracking-tight">
                                We'll Be Right Back
                            </h2>
                        </div>

                        <p className="text-sm text-slate-600 font-sans leading-relaxed">
                            {message || 'Personal Wealth Manager is currently undergoing scheduled system maintenance.'}
                        </p>
                    </div>

                    {/* Operational Details Grid */}
                    <div className="border border-slate-200 bg-slate-50 p-5 space-y-3 font-mono text-xs">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                            <span className="text-slate-500 uppercase">SYSTEM STATUS</span>
                            <span className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 border border-amber-300">
                                MAINTENANCE_MODE
                            </span>
                        </div>

                        <div className="space-y-2 text-[11px] text-slate-600">
                            <div className="flex items-start gap-2">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                <span>All financial records, accounts, and goal milestones are encrypted and fully preserved.</span>
                            </div>
                            <div className="flex items-start gap-2">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                                <span>Normal services will resume automatically once the update window completes.</span>
                            </div>
                        </div>
                    </div>

                    {/* Action Toolbar */}
                    <div className="space-y-3 pt-2">
                        <Link
                            href={route('login')}
                            className="w-full py-3 bg-slate-900 text-white hover:bg-slate-800 font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] cursor-pointer"
                        >
                            <span>Superadmin & Support Login</span>
                            <ArrowRight className="h-4 w-4" />
                        </Link>

                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="w-full py-2.5 border-2 border-slate-900 bg-white text-slate-900 hover:bg-slate-100 font-mono text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                        >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>Check Status (Reload)</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
