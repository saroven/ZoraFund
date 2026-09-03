import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';
import { ShieldCheck, TrendingUp, Wallet, ArrowUpRight, Lock } from 'lucide-react';

export default function GuestLayout({ children }: PropsWithChildren) {
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row font-sans antialiased selection:bg-indigo-500/10 selection:text-indigo-600">
            {/* Left Hero Panel (Desktop) */}
            <div className="lg:w-1/2 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-8 lg:p-16 flex flex-col justify-between relative overflow-hidden">
                {/* Background Glow Accents */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

                {/* Top Brand Header */}
                <div className="relative z-10 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-3 group">
                        <div className="h-10 w-10 rounded-2xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white font-black text-xl shadow-md group-hover:scale-105 transition-transform">
                            Z
                        </div>
                        <div>
                            <span className="text-lg font-black tracking-tight text-white block">ZoraFund</span>
                            <span className="text-[10px] font-semibold text-indigo-400 tracking-wider uppercase block">Personal Wealth Manager</span>
                        </div>
                    </Link>

                    <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800/80 border border-slate-700/60 text-slate-300 text-xs font-semibold">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                        <span>256-Bit Encrypted</span>
                    </div>
                </div>

                {/* Center Hero Content */}
                <div className="relative z-10 my-12 space-y-8 max-w-lg">
                    <div className="space-y-3">
                        <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider border border-indigo-500/30">
                            Zora Suite 2026
                        </span>
                        <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
                            Master Your Financial Growth & Net Worth.
                        </h1>
                        <p className="text-sm text-slate-300 leading-relaxed">
                            Comprehensive asset tracking, multi-account analytics, intelligent savings goals, and cash flow intelligence in one secure dashboard.
                        </p>
                    </div>

                    {/* Preview Feature Card */}
                    <div className="bg-slate-800/80 border border-slate-700/80 rounded-3xl p-6 shadow-xl space-y-4 backdrop-blur-sm">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-xl bg-indigo-600/30 border border-indigo-500/40 text-indigo-400 flex items-center justify-center font-bold">
                                    <TrendingUp className="h-5 w-5" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-slate-300">Net Wealth Trajectory</p>
                                    <p className="text-base font-black text-white tabular-nums font-sans">৳ 4,850,000</p>
                                </div>
                            </div>
                            <span className="text-xs font-bold text-emerald-400 bg-emerald-500/20 border border-emerald-500/30 px-2.5 py-1 rounded-full flex items-center gap-1">
                                <ArrowUpRight className="h-3 w-3" />
                                +14.2%
                            </span>
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-700/60 text-[11px]">
                            <div>
                                <span className="text-slate-400 block">Bank Funds</span>
                                <span className="text-white font-bold tabular-nums font-sans">৳ 2.4M</span>
                            </div>
                            <div>
                                <span className="text-slate-400 block">Mobile Wallets</span>
                                <span className="text-white font-bold tabular-nums font-sans">৳ 650K</span>
                            </div>
                            <div>
                                <span className="text-slate-400 block">Investments</span>
                                <span className="text-white font-bold tabular-nums font-sans">৳ 1.8M</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Bottom Footer Credits */}
                <div className="relative z-10 text-xs text-slate-400 flex items-center justify-between border-t border-slate-800/80 pt-6">
                    <span>&copy; {new Date().getFullYear()} ZoraFund. All rights reserved.</span>
                    <div className="flex items-center gap-4">
                        <span className="hover:text-white transition-colors cursor-pointer">Privacy</span>
                        <span className="hover:text-white transition-colors cursor-pointer">Security</span>
                    </div>
                </div>
            </div>

            {/* Right Form Card Panel */}
            <div className="lg:w-1/2 flex items-center justify-center p-6 sm:p-12 lg:p-16 bg-slate-50">
                <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 p-8 sm:p-10 shadow-xl space-y-6">
                    {children}
                </div>
            </div>
        </div>
    );
}
