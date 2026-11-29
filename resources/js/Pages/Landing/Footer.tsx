import { Link } from '@inertiajs/react';
import { ShieldCheck, Smartphone } from 'lucide-react';
import PwaInstallButton from '@/Components/PwaInstallButton';

interface FooterProps {
    onOpenSecurityModal: () => void;
}

export default function Footer({ onOpenSecurityModal }: FooterProps) {
    return (
        <footer className="border-t border-slate-200 py-12 bg-white text-xs font-mono text-slate-500">
            <div className="max-w-7xl mx-auto px-6 lg:px-12 flex flex-col sm:flex-row items-center justify-between gap-6">

                {/* Left: Brand & Copyright */}
                <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left">
                    <div className="flex items-center gap-2">
                        <div className="h-6 w-6 bg-slate-900 text-white font-serif font-bold text-xs flex items-center justify-center rounded-xs">
                            Z
                        </div>
                        <span className="font-bold text-slate-900 font-sans">ZoraFund</span>
                    </div>
                    <span>&copy; {new Date().getFullYear()} ZoraFund Inc. All rights reserved.</span>
                </div>

                {/* Right: Semantic Links */}
                <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 sm:gap-6 text-slate-600 font-sans">
                    <Link
                        href={route('login')}
                        className="hover:text-slate-900 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                    >
                        Sign In
                    </Link>
                    <Link
                        href={route('register')}
                        className="hover:text-slate-900 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                    >
                        Register
                    </Link>
                    <a
                        href="https://github.com/saroven/ZoraFund/releases/latest/download/zorafund.apk"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-slate-900 transition-colors inline-flex items-center gap-1.5 font-medium"
                    >
                        <Smartphone className="h-3.5 w-3.5" />
                        <span>Download Android APK</span>
                    </a>
                    <PwaInstallButton variant="link" />
                    <button
                        type="button"
                        onClick={onOpenSecurityModal}
                        className="hover:text-slate-900 transition-colors inline-flex items-center gap-1.5 text-emerald-800 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 cursor-pointer"
                    >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Security & Privacy</span>
                    </button>
                </div>

            </div>
        </footer>
    );
}
