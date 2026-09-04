import { PageProps } from '@/types';
import { Head } from '@inertiajs/react';
import { useState } from 'react';

import Navbar from './Landing/Navbar';
import HeroSection from './Landing/HeroSection';
import ProblemSection from './Landing/ProblemSection';
import NetWorthSection from './Landing/NetWorthSection';
import IntelligenceSection from './Landing/IntelligenceSection';
import InvestmentsSection from './Landing/InvestmentsSection';
import CashflowSection from './Landing/CashflowSection';
import SecuritySection from './Landing/SecuritySection';
import PhilosophySection from './Landing/PhilosophySection';
import FinalCtaSection from './Landing/FinalCtaSection';
import Footer from './Landing/Footer';
import SecurityModal from './Landing/SecurityModal';

export default function Welcome({ auth }: PageProps) {
    const [securityModalOpen, setSecurityModalOpen] = useState(false);

    return (
        <>
            <Head>
                <title>ZoraFund — Personal Wealth & Net Position Command Center</title>
                <meta name="description" content="Consolidate bank accounts, BO stock portfolios, FDR/DPS schemes, real estate, and loans into one unified net worth command center." />
                
                {/* Open Graph / Facebook */}
                <meta property="og:type" content="website" />
                <meta property="og:title" content="ZoraFund — Personal Wealth & Net Position Command Center" />
                <meta property="og:description" content="Consolidate bank accounts, BO stock portfolios, FDR/DPS schemes, real estate, and loans into one unified net worth command center." />
                <meta property="og:site_name" content="ZoraFund" />

                {/* Twitter */}
                <meta name="twitter:card" content="summary_large_image" />
                <meta name="twitter:title" content="ZoraFund — Personal Wealth & Net Position Command Center" />
                <meta name="twitter:description" content="Consolidate bank accounts, BO stock portfolios, FDR/DPS schemes, real estate, and loans into one unified net worth command center." />
            </Head>

            {/* Skip to Main Content Link for Keyboard / Screen Reader Accessibility */}
            <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-slate-900 focus:text-white focus:font-mono focus:text-xs focus:uppercase focus:tracking-wider focus:outline-none focus:ring-2 focus:ring-emerald-400"
            >
                Skip to main content
            </a>

            <div className="min-h-screen bg-[#FBFBFA] text-slate-900 font-sans antialiased selection:bg-slate-200 selection:text-slate-900">
                {/* Minimal Top Brand Line */}
                <div className="h-1.5 w-full bg-slate-900" />

                {/* Header Navigation with Mobile Drawer */}
                <Navbar
                    auth={auth}
                    onOpenSecurityModal={() => setSecurityModalOpen(true)}
                />

                {/* Main Content Sections */}
                <main id="main-content">
                    {/* 1. Hero: Consolidated Balance Sheet & 6 Converging Feeds */}
                    <HeroSection auth={auth} />

                    {/* 2. Problem: 10 Scattered Sources to 1 Ledger */}
                    <ProblemSection />

                    {/* 3. Net Worth: Responsive Formula & Quarterly Timeline */}
                    <NetWorthSection />

                    {/* 4. Financial Intelligence Engine */}
                    <IntelligenceSection />

                    {/* 5. Investments & Asset Allocation Ledger */}
                    <InvestmentsSection />

                    {/* 6. Cashflow Velocity & Lifecycle */}
                    <CashflowSection />

                    {/* 7. Privacy, Security & Data Sovereignty */}
                    <SecuritySection
                        onOpenSecurityModal={() => setSecurityModalOpen(true)}
                    />

                    {/* 8. Editorial Philosophy & Local Asset Class Tags */}
                    <PhilosophySection />

                    {/* 9. Final Call to Action */}
                    <FinalCtaSection auth={auth} />
                </main>

                {/* Footer with Semantic Links */}
                <Footer
                    onOpenSecurityModal={() => setSecurityModalOpen(true)}
                />

                {/* Interactive Security & Architecture Guarantee Modal */}
                <SecurityModal
                    isOpen={securityModalOpen}
                    onClose={() => setSecurityModalOpen(false)}
                />
            </div>
        </>
    );
}