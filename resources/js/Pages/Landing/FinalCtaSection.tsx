import { PageProps } from '@/types';
import { Link } from '@inertiajs/react';
import { ArrowRight, ShieldCheck, Users, Landmark, Lock } from 'lucide-react';
import { useScrollReveal } from '@/hooks/useScrollReveal';

interface FinalCtaSectionProps {
    auth: PageProps['auth'];
}

export default function FinalCtaSection({ auth }: FinalCtaSectionProps) {
    const { ref, isVisible } = useScrollReveal();

    return (
        <section
            ref={ref}
            className={`py-20 sm:py-28 lg:py-32 bg-background transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
        >
            <div className="max-w-4xl mx-auto px-6 lg:px-12 text-center space-y-10">
                <div className="inline-flex items-center gap-2 px-3 py-1 border border-slate-300 bg-white text-slate-700 text-xs font-mono uppercase tracking-wider">
                    Start Your Wealth Journey
                </div>

                <h2 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-normal text-slate-900 leading-tight">
                    Know your money.<br />
                    <span className="italic text-slate-700">Build with clarity.</span>
                </h2>

                <p className="text-base sm:text-lg text-slate-600 max-w-xl mx-auto leading-relaxed font-normal">
                    Join disciplined wealth builders, engineers, doctors, and family stewards tracking their financial future with ZoraFund.
                </p>

                {/* Social Proof Stats Banner */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                    <div className="p-4 bg-white border border-slate-200 rounded-xs shadow-2xs space-y-1">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-slate-500">
                            <Landmark className="h-3.5 w-3.5 text-slate-700" />
                            <span>Assets Tracked</span>
                        </div>
                        <div className="text-xl font-mono font-bold text-slate-900">৳ 12+ Crore</div>
                    </div>
                    <div className="p-4 bg-white border border-slate-200 rounded-xs shadow-2xs space-y-1">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-slate-500">
                            <Users className="h-3.5 w-3.5 text-slate-700" />
                            <span>Active Stewards</span>
                        </div>
                        <div className="text-xl font-mono font-bold text-slate-900">500+ Portfolios</div>
                    </div>
                    <div className="p-4 bg-white border border-slate-200 rounded-xs shadow-2xs space-y-1">
                        <div className="flex items-center justify-center gap-1.5 text-xs font-mono text-slate-500">
                            <Lock className="h-3.5 w-3.5 text-slate-700" />
                            <span>Security Rating</span>
                        </div>
                        <div className="text-xl font-mono font-bold text-emerald-700">100% Isolated</div>
                    </div>
                </div>

                <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
                    <Link
                        href={auth.user ? route('dashboard') : route('register')}
                        className="btn-editorial-primary w-full sm:w-auto"
                    >
                        <span>{auth.user ? 'Open Your Dashboard' : 'Get Started Free'}</span>
                        <ArrowRight className="h-4 w-4" />
                    </Link>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-mono text-slate-500 pt-2">
                    <span className="inline-flex items-center gap-1.5 text-emerald-800 font-medium">
                        <ShieldCheck className="h-4 w-4 text-emerald-700" />
                        No Bank Logins Needed
                    </span>
                    <span className="hidden sm:inline text-slate-300">•</span>
                    <span>Free Forever for Core Tracking</span>
                </div>
            </div>
        </section>
    );
}
