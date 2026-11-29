import { PageProps } from '@/types';
import { Link, router } from '@inertiajs/react';
import { ArrowRight, Menu, X, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ApplicationLogo from '@/Components/ApplicationLogo';

interface NavbarProps {
    auth: PageProps['auth'];
}

export default function Navbar({ auth }: NavbarProps) {
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const drawerRef = useRef<HTMLDivElement>(null);

    // Auto close on Inertia navigation event
    useEffect(() => {
        const unbind = router.on('navigate', () => {
            setMobileMenuOpen(false);
        });
        return () => unbind();
    }, []);

    // Focus trapping and Escape key management
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (!mobileMenuOpen) return;

            if (e.key === 'Escape') {
                setMobileMenuOpen(false);
                menuButtonRef.current?.focus();
                return;
            }

            if (e.key === 'Tab' && drawerRef.current) {
                const focusableElements = drawerRef.current.querySelectorAll<HTMLElement>(
                    'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
                );

                if (focusableElements.length === 0) return;

                const firstElement = focusableElements[0];
                const lastElement = focusableElements[focusableElements.length - 1];

                if (e.shiftKey) {
                    if (document.activeElement === firstElement) {
                        e.preventDefault();
                        lastElement.focus();
                    }
                } else {
                    if (document.activeElement === lastElement) {
                        e.preventDefault();
                        firstElement.focus();
                    }
                }
            }
        };

        let focusTimer: ReturnType<typeof setTimeout> | undefined;

        if (mobileMenuOpen) {
            document.addEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'hidden';

            // Set initial focus into drawer
            focusTimer = setTimeout(() => {
                const firstFocusable = drawerRef.current?.querySelector<HTMLElement>('a, button');
                firstFocusable?.focus();
            }, 50);
        } else {
            document.body.style.overflow = 'unset';
        }

        return () => {
            if (focusTimer) clearTimeout(focusTimer);
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = 'unset';
        };
    }, [mobileMenuOpen]);

    const closeMenu = () => {
        setMobileMenuOpen(false);
        menuButtonRef.current?.focus();
    };

    return (
        <>
            <header className="border-b border-slate-200/80 bg-background/95 sticky top-0 z-50 backdrop-blur-sm">
            <div className="max-w-7xl mx-auto px-6 lg:px-12 h-20 flex items-center justify-between">
                {/* Brand Logo */}
                <ApplicationLogo 
                    theme="dark" 
                    size="lg" 
                    interactive={true} 
                />

                {/* Desktop Navigation Links */}
                <nav
                    className="hidden md:flex items-center gap-8 text-xs font-semibold uppercase tracking-wider text-slate-600"
                    aria-label="Primary Navigation"
                >
                    <a
                        href="#net-worth"
                        className="hover:text-slate-900 transition-colors py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs"
                    >
                        Net Worth
                    </a>
                    <a
                        href="#intelligence"
                        className="hover:text-slate-900 transition-colors py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs"
                    >
                        Intelligence
                    </a>
                    <a
                        href="#investments"
                        className="hover:text-slate-900 transition-colors py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs"
                    >
                        Investments
                    </a>
                    <a
                        href="#cashflow"
                        className="hover:text-slate-900 transition-colors py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs"
                    >
                        Cashflow
                    </a>
                    <a
                        href="#security"
                        className="hover:text-slate-900 transition-colors py-1 inline-flex items-center gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs text-emerald-800"
                    >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>Security</span>
                    </a>
                    <Link
                        href={route('download')}
                        className="hover:text-slate-900 transition-colors py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs"
                    >
                        Download
                    </Link>
                </nav>

                {/* Desktop Actions */}
                <div className="hidden md:flex items-center gap-4">
                    {auth.user ? (
                        <Link
                            href={route('dashboard')}
                            className="btn-editorial-nav"
                        >
                            <span>Dashboard</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    ) : (
                        <>
                            <Link
                                href={route('login')}
                                className="text-xs font-semibold uppercase tracking-wider text-slate-700 hover:text-slate-900 px-3 py-2 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs"
                            >
                                Sign In
                            </Link>
                            <Link
                                href={route('register')}
                                className="btn-editorial-nav"
                            >
                                <span>Get Started</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        </>
                    )}
                </div>

                {/* Mobile Menu Button */}
                <div className="flex md:hidden items-center gap-2">
                    {auth.user ? (
                        <Link
                            href={route('dashboard')}
                            className="px-3 py-2 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                            <span>Dashboard</span>
                            <ArrowRight className="h-3 w-3" />
                        </Link>
                    ) : (
                        <>
                            <Link
                                href={route('login')}
                                className="px-2.5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-700 hover:text-slate-900 whitespace-nowrap transition-colors"
                            >
                                Sign In
                            </Link>
                            <Link
                                href={route('register')}
                                className="px-3 py-2 bg-slate-900 text-white text-xs font-bold uppercase tracking-wider inline-flex items-center gap-1.5 whitespace-nowrap"
                            >
                                <span>Start</span>
                                <ArrowRight className="h-3 w-3" />
                            </Link>
                        </>
                    )}
                    <button
                        ref={menuButtonRef}
                        type="button"
                        onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        className="p-2.5 text-slate-900 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-xs cursor-pointer"
                        aria-expanded={mobileMenuOpen}
                        aria-controls={mobileMenuOpen ? "mobile-navigation" : undefined}
                        aria-label={mobileMenuOpen ? 'Close mobile navigation menu' : 'Open mobile navigation menu'}
                    >
                        {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                    </button>
                </div>
            </div>
            </header>

            {/* Mobile Navigation Drawer & Backdrop (rendered outside <header> so backdrop-blur doesn't trap fixed positioning) */}
            {mobileMenuOpen && (
                <>
                    {/* Backdrop */}
                    <div
                        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-40 md:hidden"
                        onClick={closeMenu}
                        aria-hidden="true"
                    />

                    {/* Drawer */}
                    <div
                        id="mobile-navigation"
                        ref={drawerRef}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Mobile Navigation Menu"
                        className="md:hidden fixed inset-0 bg-background z-50 flex flex-col p-6 overflow-y-auto overscroll-contain shadow-2xl"
                    >
                        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                            <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500">
                                Navigation Menu
                            </span>
                            <button
                                type="button"
                                onClick={closeMenu}
                                className="p-1.5 text-slate-700 hover:text-slate-900 hover:bg-slate-200/60 rounded-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 cursor-pointer"
                                aria-label="Close navigation menu"
                            >
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <nav className="flex flex-col space-y-4 pt-2 text-base font-serif" aria-label="Mobile Navigation Links">
                            <a
                                href="#net-worth"
                                onClick={closeMenu}
                                className="py-3 px-4 border-b border-slate-200 text-slate-900 hover:bg-slate-100 font-medium transition-colors flex items-center justify-between focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                            >
                                <span>Net Worth</span>
                                <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">01</span>
                            </a>
                            <a
                                href="#intelligence"
                                onClick={closeMenu}
                                className="py-3 px-4 border-b border-slate-200 text-slate-900 hover:bg-slate-100 font-medium transition-colors flex items-center justify-between focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                            >
                                <span>Intelligence</span>
                                <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">02</span>
                            </a>
                            <a
                                href="#investments"
                                onClick={closeMenu}
                                className="py-3 px-4 border-b border-slate-200 text-slate-900 hover:bg-slate-100 font-medium transition-colors flex items-center justify-between focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                            >
                                <span>Investments</span>
                                <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">03</span>
                            </a>
                            <a
                                href="#cashflow"
                                onClick={closeMenu}
                                className="py-3 px-4 border-b border-slate-200 text-slate-900 hover:bg-slate-100 font-medium transition-colors flex items-center justify-between focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                            >
                                <span>Cashflow</span>
                                <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">04</span>
                            </a>
                            <a
                                href="#security"
                                onClick={closeMenu}
                                className="py-3 px-4 border-b border-slate-200 text-emerald-900 hover:bg-slate-100 font-medium transition-colors flex items-center justify-between focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                            >
                                <span className="flex items-center gap-2">
                                    <ShieldCheck className="h-4 w-4 text-emerald-700" />
                                    <span>Security & Privacy</span>
                                </span>
                                <span className="text-xs font-mono text-emerald-700 font-bold uppercase tracking-wider">100% Private</span>
                            </a>
                            <Link
                                href={route('download')}
                                onClick={closeMenu}
                                className="py-3 px-4 border-b border-slate-200 text-slate-900 hover:bg-slate-100 font-medium transition-colors flex items-center justify-between focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                            >
                                <span>Download App</span>
                                <span className="text-xs font-mono text-slate-500 uppercase tracking-wider">APK / PWA</span>
                            </Link>
                        </nav>

                        <div className="mt-8 pt-6 border-t border-slate-200 flex flex-col gap-3">
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    onClick={closeMenu}
                                    className="w-full py-3.5 bg-slate-900 text-white font-mono text-xs font-bold uppercase tracking-wider text-center inline-flex items-center justify-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                                >
                                    <span>Go to Dashboard</span>
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('register')}
                                        onClick={closeMenu}
                                        className="w-full py-3.5 bg-slate-900 text-white font-mono text-xs font-bold uppercase tracking-wider text-center inline-flex items-center justify-center gap-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 shadow-xs"
                                    >
                                        <span>Get Started Free</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </Link>
                                    <Link
                                        href={route('login')}
                                        onClick={closeMenu}
                                        className="w-full py-3.5 border border-slate-300 bg-white text-slate-900 font-mono text-xs font-bold uppercase tracking-wider text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                                    >
                                        Sign In to Account
                                    </Link>
                                </>
                            )}
                            <p className="text-[11px] font-mono text-slate-500 text-center pt-2">
                                Zero bank credentials required • Instant setup
                            </p>
                        </div>
                    </div>
                </>
            )}
        </>
    );
}
