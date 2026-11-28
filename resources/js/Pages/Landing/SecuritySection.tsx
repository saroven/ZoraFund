import { Shield, KeyRound, Database, ArrowRight, Check } from 'lucide-react';
import { useScrollReveal } from '@/hooks/useScrollReveal';

interface SecuritySectionProps {
    onOpenSecurityModal?: () => void;
}

export default function SecuritySection({ onOpenSecurityModal }: SecuritySectionProps) {
    const { ref, isVisible } = useScrollReveal();
    const SECURITY_PILLARS = [
        {
            icon: KeyRound,
            title: 'Zero Bank Credentials Required',
            description:
                'We never ask for your banking passwords, ATM PINs, or SMS OTPs. Track wealth through clean statement imports, CSV ledgers, or self-directed inputs.',
        },
        {
            icon: Shield,
            title: '100% Data Privacy & Isolation',
            description:
                'Your net worth and portfolio data is your private property. We do not sell, monetize, analyze, or share your financial records with any third-party advertisers.',
        },
        {
            icon: Database,
            title: 'Complete Data Sovereignty & Export',
            description:
                'Export your complete financial history, budget performance, and tax certificates in CSV or PDF formats anytime. Delete your data permanently with one click.',
        },
    ];

    return (
        <section
            id="security"
            ref={ref}
            className={`py-20 sm:py-28 lg:py-32 border-b border-slate-200 bg-background transition-all duration-700 ${
                isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
            }`}
        >
            <div className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">

                {/* Section Header */}
                <div className="max-w-3xl space-y-4">
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-emerald-800 block">
                        Privacy & Security Architecture
                    </span>
                    <h2 className="font-serif text-3xl sm:text-5xl font-normal text-slate-900 leading-tight">
                        Your wealth data belongs to you.<br />
                        <span className="italic text-slate-700">Strictly and permanently.</span>
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
                        Financial tracking requires absolute trust. ZoraFund is engineered with strict privacy defaults, multi-tenant database isolation, and zero third-party data broker integrations.
                    </p>
                </div>

                {/* 3 Pillars Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {SECURITY_PILLARS.map((pillar, idx) => {
                        const Icon = pillar.icon;
                        return (
                            <div
                                key={pillar.title}
                                className="rounded-xl border border-slate-200 bg-white p-8 space-y-4 shadow-xs flex flex-col justify-between"
                            >
                                <div className="space-y-4">
                                    <div className="h-10 w-10 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                                        <Icon className="h-5 w-5 text-emerald-400" />
                                    </div>
                                    <h3 className="font-serif text-xl font-bold text-slate-900">
                                        {pillar.title}
                                    </h3>
                                    <p className="text-sm text-slate-600 leading-relaxed font-sans">
                                        {pillar.description}
                                    </p>
                                </div>

                                <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-mono text-emerald-800 font-semibold">
                                    <Check className="h-4 w-4" />
                                    <span>Verified Architecture</span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Security Reassurance Banner */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-6 shadow-xs">
                    <div className="space-y-1 text-center sm:text-left">
                        <h3 className="font-serif text-lg font-bold text-slate-900">
                            Looking for our security technical specifications?
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 font-sans">
                            Read how we handle UUID isolation, session encryption, and data retention policies.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onOpenSecurityModal}
                        className="w-full sm:w-auto justify-center px-6 py-3 rounded-lg border border-slate-900 hover:bg-slate-900 hover:text-white text-slate-900 text-xs font-semibold transition-colors inline-flex items-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 cursor-pointer shrink-0"
                    >
                        <span>View Security Details</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                </div>

            </div>
        </section>
    );
}
