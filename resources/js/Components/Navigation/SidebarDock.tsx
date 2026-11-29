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
    X,
    PanelLeftClose,
    PanelLeftOpen,
    Smartphone,
    type LucideIcon
} from 'lucide-react';
import ApplicationLogo from '@/Components/ApplicationLogo';
import { MotionTabPill } from '@/Components/Motion/MotionPrimitives';

interface NavGroup {
    title: string;
    items: {
        name: string;
        href: string;
        icon: LucideIcon;
        active: boolean;
    }[];
}

interface SidebarContentProps {
    isCompact?: boolean;
    layoutIdPrefix: string;
    navGroups: NavGroup[];
    isProfileActive: boolean;
    isBillingActive: boolean;
    onMobileClose: () => void;
    onToggleCollapse?: () => void;
}

function SidebarContent({
    isCompact = false,
    layoutIdPrefix,
    navGroups,
    isProfileActive,
    isBillingActive,
    onMobileClose,
    onToggleCollapse,
}: SidebarContentProps) {
    const pillLayoutId = `${layoutIdPrefix}-sidebar-active-pill`;
    return (
        <div className="flex flex-col h-full bg-white text-slate-900 font-sans">
            {/* Brand Header */}
            <div className={`h-16 lg:h-20 flex items-center border-b border-slate-200 ${isCompact ? 'px-3 justify-center' : 'px-5 justify-between'}`}>
                {!isCompact && (
                    <ApplicationLogo
                        href={route('dashboard')}
                        onClick={onMobileClose}
                        theme="dark"
                        size="md"
                        showSubtitle={true}
                    />
                )}

                {onToggleCollapse && (
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                        aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
                        title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
                    >
                        {isCompact ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
                    </button>
                )}

                {/* Mobile close button */}
                <button
                    type="button"
                    onClick={onMobileClose}
                    className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                    aria-label="Close navigation menu"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            {/* Main Navigation */}
            <div className={`flex-1 py-5 space-y-5 overflow-y-auto no-scrollbar ${isCompact ? 'px-2.5' : 'px-3.5'}`}>
                {navGroups.map((group, idx) => (
                    <div key={group.title} className={`space-y-1 ${idx > 0 ? 'pt-4 border-t border-slate-100' : ''}`}>
                        {!isCompact && (
                            <p className="px-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                                {group.title}
                            </p>
                        )}
                        {group.items.map((item) => (
                            <Link
                                key={item.name}
                                href={item.href}
                                onClick={onMobileClose}
                                title={isCompact ? item.name : undefined}
                                className={`relative group flex items-center rounded-lg text-xs transition-colors ${
                                    isCompact ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                                } ${
                                    item.active
                                        ? 'text-white font-semibold'
                                        : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900'
                                }`}
                            >
                                {item.active && (
                                    <MotionTabPill
                                        layoutId={pillLayoutId}
                                        className="rounded-lg bg-slate-900 shadow-xs"
                                    />
                                )}
                                <div className="relative z-10 flex items-center gap-3">
                                    <item.icon
                                        className={`h-4 w-4 shrink-0 transition-colors ${
                                            item.active ? 'text-white' : 'text-slate-500 group-hover:text-slate-900'
                                        }`}
                                    />
                                    {!isCompact && <span>{item.name}</span>}
                                </div>
                                {!isCompact && item.active && (
                                    <div className="relative z-10 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                )}
                            </Link>
                        ))}
                    </div>
                ))}

                {/* Account / Profile links */}
                <div className="space-y-1 pt-4 border-t border-slate-100">
                    {!isCompact && (
                        <p className="px-2.5 text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Account</p>
                    )}
                    <Link
                        href={route('profile.edit')}
                        onClick={onMobileClose}
                        title={isCompact ? 'Profile & Security' : undefined}
                        className={`relative group flex items-center rounded-lg text-xs transition-colors ${
                            isCompact ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                        } ${
                            isProfileActive
                                ? 'text-white font-semibold'
                                : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900'
                        }`}
                    >
                        {isProfileActive && (
                            <MotionTabPill
                                layoutId={pillLayoutId}
                                className="rounded-lg bg-slate-900 shadow-xs"
                            />
                        )}
                        <div className="relative z-10 flex items-center gap-3">
                            <User className={`h-4 w-4 shrink-0 transition-colors ${isProfileActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-900'}`} />
                            {!isCompact && <span>Profile & Security</span>}
                        </div>
                        {!isCompact && isProfileActive && (
                            <div className="relative z-10 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        )}
                    </Link>
                    <Link
                        href={route('settings.billing')}
                        onClick={onMobileClose}
                        title={isCompact ? 'Billing & Plans' : undefined}
                        className={`relative group flex items-center rounded-lg text-xs transition-colors ${
                            isCompact ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                        } ${
                            isBillingActive
                                ? 'text-white font-semibold'
                                : 'text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900'
                        }`}
                    >
                        {isBillingActive && (
                            <MotionTabPill
                                layoutId={pillLayoutId}
                                className="rounded-lg bg-slate-900 shadow-xs"
                            />
                        )}
                        <div className="relative z-10 flex items-center gap-3">
                            <CreditCard className={`h-4 w-4 shrink-0 transition-colors ${isBillingActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-900'}`} />
                            {!isCompact && <span>Billing & Plans</span>}
                        </div>
                        {!isCompact && isBillingActive && (
                            <div className="relative z-10 h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        )}
                    </Link>
                    <Link
                        href={route('download')}
                        onClick={onMobileClose}
                        title={isCompact ? 'Download App' : undefined}
                        className={`relative group flex items-center rounded-lg text-xs transition-colors text-slate-600 font-medium hover:bg-slate-100 hover:text-slate-900 ${
                            isCompact ? 'justify-center p-2.5' : 'justify-between px-3 py-2.5'
                        }`}
                    >
                        <div className="relative z-10 flex items-center gap-3">
                            <Smartphone className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-slate-900 transition-colors" />
                            {!isCompact && <span>Download App</span>}
                        </div>
                    </Link>
                </div>
            </div>

            {/* Footer / Log out */}
            <div className={`p-3.5 border-t border-slate-200 ${isCompact ? 'flex justify-center' : ''}`}>
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    title={isCompact ? 'Sign Out' : undefined}
                    className={`flex items-center gap-3 rounded-lg text-xs font-medium text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer group ${
                        isCompact ? 'p-2.5 justify-center' : 'w-full px-3 py-2'
                    }`}
                >
                    <LogOut className="h-4 w-4 text-slate-500 group-hover:text-rose-600 transition-colors shrink-0" />
                    {!isCompact && <span>Sign Out</span>}
                </Link>
            </div>
        </div>
    );
}

interface Props {
    isMobileOpen?: boolean;
    onMobileClose?: () => void;
    collapsed?: boolean;
    onToggleCollapse?: () => void;
}

export default function SidebarDock({
    isMobileOpen = false,
    onMobileClose = () => {},
    collapsed = false,
    onToggleCollapse,
}: Props) {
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

    return (
        <>
            {/* Desktop Fixed Sidebar */}
            <aside
                className={`hidden lg:flex flex-col fixed inset-y-0 left-0 bg-white border-r border-slate-200 z-30 font-sans transition-[width] duration-200 ${
                    collapsed ? 'w-[76px]' : 'w-64'
                }`}
            >
                <SidebarContent
                    isCompact={collapsed}
                    layoutIdPrefix="desktop"
                    navGroups={navGroups}
                    isProfileActive={isProfileActive}
                    isBillingActive={isBillingActive}
                    onMobileClose={onMobileClose}
                    onToggleCollapse={onToggleCollapse}
                />
            </aside>

            {/* Mobile Slide-Over Sidebar Drawer */}
            <Dialog open={isMobileOpen} onClose={onMobileClose} className="relative z-50 lg:hidden">
                <DialogBackdrop className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity" />

                <div className="fixed inset-0 overflow-hidden">
                    <div className="pointer-events-none fixed inset-y-0 left-0 flex max-w-full pr-10">
                        <DialogPanel className="pointer-events-auto w-screen max-w-xs bg-white shadow-2xl flex flex-col border-r border-slate-200">
                            <DialogTitle className="sr-only">Navigation Menu</DialogTitle>
                            <SidebarContent
                                isCompact={false}
                                layoutIdPrefix="mobile"
                                navGroups={navGroups}
                                isProfileActive={isProfileActive}
                                isBillingActive={isBillingActive}
                                onMobileClose={onMobileClose}
                                onToggleCollapse={onToggleCollapse}
                            />
                        </DialogPanel>
                    </div>
                </div>
            </Dialog>
        </>
    );
}
