import { Dialog, DialogPanel, DialogBackdrop, DialogTitle } from '@headlessui/react';
import { Link, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    Wallet,
    ArrowLeftRight,
    Target,
    BarChart3,
    PieChart,
    User,
    LogOut,
    Plus,
    CreditCard,
    Handshake,
    RefreshCw,
    X
} from 'lucide-react';
import ApplicationLogo from '@/Components/ApplicationLogo';
import { MotionTabPill } from '@/Components/Motion/MotionPrimitives';

interface Props {
    onOpenQuickAction?: () => void;
    isMobileOpen?: boolean;
    onMobileClose?: () => void;
}

export default function SidebarDock({ onOpenQuickAction = () => {}, isMobileOpen = false, onMobileClose = () => {} }: Props) {
    const { url } = usePage();

    const isRouteActive = (routePattern: string, pathPrefix: string) => {
        try {
            if (typeof route !== 'undefined' && route().current(routePattern)) {
                return true;
            }
        } catch (e) {
            // fallback
        }
        if (pathPrefix === '/dashboard') {
            return url === '/dashboard' || url === '/';
        }
        return url.startsWith(pathPrefix);
    };

    const navGroups = [
        {
            title: 'My Money',
            items: [
                {
                    name: 'Home',
                    href: route('dashboard'),
                    icon: LayoutDashboard,
                    active: isRouteActive('dashboard', '/dashboard'),
                },
                {
                    name: 'Accounts',
                    href: route('accounts.index'),
                    icon: Wallet,
                    active: isRouteActive('accounts.*', '/accounts'),
                },
                {
                    name: 'Transactions',
                    href: route('transactions.index'),
                    icon: ArrowLeftRight,
                    active: isRouteActive('transactions.*', '/transactions'),
                },
                {
                    name: 'Bills & Auto-Pay',
                    href: route('recurring.index'),
                    icon: RefreshCw,
                    active: isRouteActive('recurring.*', '/recurring'),
                },
            ],
        },
        {
            title: 'Planning',
            items: [
                {
                    name: 'Budgets',
                    href: route('budgets.index'),
                    icon: PieChart,
                    active: isRouteActive('budgets.*', '/budgets'),
                },
                {
                    name: 'Savings Goals',
                    href: route('goals.index'),
                    icon: Target,
                    active: isRouteActive('goals.*', '/goals'),
                },
                {
                    name: 'Reports',
                    href: route('reports.index'),
                    icon: BarChart3,
                    active: isRouteActive('reports.*', '/reports'),
                },
            ],
        },
        {
            title: 'Loans & People',
            items: [
                {
                    name: 'Loans & People',
                    href: route('debts.index'),
                    icon: Handshake,
                    active:
                        isRouteActive('debts.*', '/debts') ||
                        isRouteActive('lendings.*', '/lendings') ||
                        isRouteActive('contacts.*', '/contacts'),
                },
            ],
        },
    ];

    const isProfileActive = isRouteActive('profile.*', '/profile');
    const isBillingActive = isRouteActive('settings.billing*', '/settings/billing');

    const SidebarContent = () => (
        <div className="flex flex-col h-full bg-slate-900 text-white font-sans">
            {/* Brand Header */}
            <div className="h-20 px-6 flex items-center justify-between border-b border-slate-800">
                <ApplicationLogo 
                    href={route('dashboard')} 
                    onClick={onMobileClose} 
                    theme="light" 
                    size="md" 
                    showSubtitle={true} 
                />

                {/* Mobile close button */}
                <button
                    onClick={onMobileClose}
                    className="lg:hidden p-1 text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Close navigation menu"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            {/* Main Navigation */}
            <div className="flex-1 px-4 py-6 space-y-5 overflow-y-auto no-scrollbar font-mono">
                {navGroups.map((group, idx) => (
                    <div key={group.title} className={`space-y-1 ${idx > 0 ? 'pt-4 border-t border-slate-800' : ''}`}>
                        <p className="px-2 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-2.5">
                            {group.title}
                        </p>
                        {group.items.map((item) => (
                            <Link
                                key={item.name}
                                href={item.href}
                                onClick={onMobileClose}
                                className={`relative group flex items-center justify-between px-3 py-2.5 rounded-lg text-xs transition-colors ${
                                    item.active
                                        ? 'text-white font-semibold'
                                        : 'text-slate-400 font-medium hover:bg-slate-800/70 hover:text-white'
                                }`}
                            >
                                {item.active && (
                                    <MotionTabPill
                                        layoutId="sidebar-active-pill"
                                        className="absolute inset-0 rounded-lg bg-white/10 border border-white/10"
                                    />
                                )}
                                <div className="relative z-10 flex items-center gap-3 font-sans">
                                    <item.icon
                                        className={`h-4 w-4 shrink-0 transition-colors ${
                                            item.active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                                        }`}
                                    />
                                    <span>{item.name}</span>
                                </div>
                                {item.active && (
                                    <div className="relative z-10 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                )}
                            </Link>
                        ))}
                    </div>
                ))}

                {/* Account / Profile links */}
                <div className="space-y-1 pt-4 border-t border-slate-800">
                    <p className="px-2 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-3">Account</p>
                    <Link
                        href={route('profile.edit')}
                        onClick={onMobileClose}
                        className={`group flex items-center justify-between px-3 py-2.5 text-xs transition-colors ${
                            isProfileActive
                                ? 'bg-white/10 text-white font-bold border-l-2 border-white pl-2.5'
                                : 'text-slate-400 font-medium hover:bg-slate-800/80 hover:text-white'
                        }`}
                    >
                        <div className="flex items-center gap-3 font-sans">
                            <User className={`h-4 w-4 shrink-0 transition-colors ${isProfileActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                            <span>Profile & Security</span>
                        </div>
                        {isProfileActive && (
                            <div className="h-1.5 w-1.5 bg-emerald-400" />
                        )}
                    </Link>
                    <Link
                        href={route('settings.billing')}
                        onClick={onMobileClose}
                        className={`group flex items-center justify-between px-3 py-2.5 text-xs transition-colors ${
                            isBillingActive
                                ? 'bg-white/10 text-white font-bold border-l-2 border-white pl-2.5'
                                : 'text-slate-400 font-medium hover:bg-slate-800/80 hover:text-white'
                        }`}
                    >
                        <div className="flex items-center gap-3 font-sans">
                            <CreditCard className={`h-4 w-4 shrink-0 transition-colors ${isBillingActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                            <span>Billing & Plans</span>
                        </div>
                        {isBillingActive && (
                            <div className="h-1.5 w-1.5 bg-emerald-400" />
                        )}
                    </Link>
                </div>
            </div>

            {/* Footer / Log out */}
            <div className="p-4 border-t border-slate-800 font-mono">
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="w-full flex items-center gap-3 px-3 py-2 text-xs text-slate-400 hover:text-rose-400 transition-colors cursor-pointer group"
                >
                    <LogOut className="h-4 w-4 text-slate-400 group-hover:text-rose-400 transition-colors" />
                    <span>Sign Out</span>
                </Link>
            </div>
        </div>
    );

    return (
        <>
            {/* Desktop Fixed Sidebar */}
            <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-64 bg-slate-900 border-r border-slate-800 z-30 text-white font-sans">
                <SidebarContent />
            </aside>

            {/* Mobile Slide-Over Sidebar Drawer */}
            <Dialog open={isMobileOpen} onClose={onMobileClose} className="relative z-50 lg:hidden">
                <DialogBackdrop className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" />

                <div className="fixed inset-0 overflow-hidden">
                    <div className="pointer-events-none fixed inset-y-0 left-0 flex max-w-full pr-10">
                        <DialogPanel className="pointer-events-auto w-screen max-w-xs bg-slate-900 shadow-2xl flex flex-col border-r-2 border-slate-800">
                            <DialogTitle className="sr-only">Navigation Menu</DialogTitle>
                            <SidebarContent />
                        </DialogPanel>
                    </div>
                </div>
            </Dialog>
        </>
    );
}
