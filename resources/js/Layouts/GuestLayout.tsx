import { Link, usePage } from '@inertiajs/react';
import { PropsWithChildren, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import SecurityModal from '@/Components/SecurityModal';
import ApplicationLogo from '@/Components/ApplicationLogo';

export default function GuestLayout({ children }: PropsWithChildren) {
    const { system_settings } = usePage().props as any;
    const [securityModalOpen, setSecurityModalOpen] = useState(false);
    const [isBannerDismissed, setIsBannerDismissed] = useState(false);

    return (
        <div className="min-h-screen bg-background text-slate-900 flex flex-col font-sans antialiased">
            {/* Global Announcement Banner */}
            {system_settings?.announcement_enabled && !isBannerDismissed && (
                <div className={`px-4 py-2 text-xs font-sans border-b flex items-center justify-between transition-all ${
                    system_settings.announcement_type === 'warning' ? 'bg-amber-50 text-amber-900 border-amber-300' :
                    system_settings.announcement_type === 'danger' ? 'bg-rose-50 text-rose-900 border-rose-300' :
                    system_settings.announcement_type === 'success' ? 'bg-emerald-50 text-emerald-900 border-emerald-300' :
                    'bg-slate-900 text-white border-slate-900'
                }`}>
                    <div className="flex items-center gap-2 mx-auto">
                        <span className="font-medium">{system_settings.announcement_text}</span>
                    </div>
                    {system_settings.announcement_dismissible && (
                        <button
                            type="button"
                            onClick={() => setIsBannerDismissed(true)}
                            className="font-mono text-[10px] uppercase font-bold border border-current px-1.5 py-0.5 opacity-80 hover:opacity-100 cursor-pointer"
                        >
                            Dismiss [X]
                        </button>
                    )}
                </div>
            )}

            <div className="flex-1 flex flex-col lg:flex-row">
            
            {/* Mobile Header Bar (Visible only on mobile/tablet) */}
            <div className="lg:hidden bg-slate-900 text-white p-6 flex items-center justify-between border-b border-slate-800">
                <ApplicationLogo 
                    theme="light" 
                    size="md" 
                    showSubtitle={true} 
                />

                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-mono">
                    <ShieldCheck className="h-3 w-3 text-emerald-400" />
                    <span>Encrypted Ledger</span>
                </div>
            </div>

            {/* Left Column: Editorial Side Panel (Desktop only) */}
            <div className="hidden lg:flex lg:w-5/12 bg-slate-900 text-white p-12 lg:p-16 flex-col justify-between border-r border-slate-800 relative">
                
                {/* Desktop Brand Header */}
                <div className="flex items-center justify-between">
                    <ApplicationLogo 
                        theme="light" 
                        size="xl" 
                        showSubtitle={true} 
                    />

                    <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-mono">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Encrypted Ledger</span>
                    </div>
                </div>

                {/* Center Content: Restrained Wealth Instrument */}
                <div className="my-12 space-y-8 max-w-md">
                    <div className="space-y-4">
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 block">
                            ZORA SUITE ARCHITECTURE
                        </span>
                        <h1 className="font-serif text-3xl sm:text-4xl font-normal text-white leading-tight">
                            Know your money.<br />
                            <span className="italic text-slate-300">Build with clarity.</span>
                        </h1>
                        <p className="text-sm text-slate-400 leading-relaxed font-normal">
                            Consolidate bank accounts, BO stock portfolios, FDR schemes, property, and cash reserves into one clear balance sheet.
                        </p>
                    </div>

                    {/* Editorial Financial Composition */}
                    <div className="rounded-2xl border border-slate-700/80 p-6 bg-slate-950/80 space-y-6">
                        <div className="space-y-1">
                            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-widest block">Consolidated Net Worth</span>
                            <div className="text-3xl font-mono font-bold text-white tabular-nums">৳ 24,86,500</div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800 text-xs font-mono">
                            <div>
                                <span className="text-slate-500 block uppercase">Total Assets</span>
                                <span className="text-white font-bold tabular-nums">৳ 32,40,000</span>
                            </div>
                            <div>
                                <span className="text-slate-500 block uppercase">Liabilities</span>
                                <span className="text-slate-400 font-bold tabular-nums">৳ 7,53,500</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Footer Credits with Interactive Modal Trigger */}
                <div className="text-xs font-mono text-slate-400 flex items-center justify-between border-t border-slate-800 pt-6">
                    <span>&copy; {new Date().getFullYear()} ZoraFund</span>
                    <div className="flex items-center gap-4">
                        <button
                            type="button"
                            onClick={() => setSecurityModalOpen(true)}
                            className="hover:text-white transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-400 rounded-xs"
                        >
                            Security & Privacy
                        </button>
                    </div>
                </div>

            </div>

            {/* Right Column: Clean Form Container (Focused & Spaced for Mobile) */}
            <div className="flex-1 flex items-center justify-center p-6 sm:p-12 lg:p-16">
                <div className="w-full max-w-md bg-white border-2 border-slate-900 p-6 sm:p-10 shadow-xs space-y-6">
                    {children}
                </div>
            </div>

            {/* Architecture & Security Guarantee Modal */}
            <SecurityModal
                isOpen={securityModalOpen}
                onClose={() => setSecurityModalOpen(false)}
            />

            </div>
        </div>
    );
}
