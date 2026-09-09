import { usePage, Link } from '@inertiajs/react';
import { PropsWithChildren, ReactNode, useMemo, useState } from 'react';
import { LayoutDashboard, Users, ArrowLeft, Menu, X, FileText, Activity, Sliders, CreditCard, LucideIcon } from 'lucide-react';
import { Dialog, DialogPanel, DialogBackdrop, DialogTitle } from '@headlessui/react';
import ToastContainer from '@/Components/ToastContainer';
import ApplicationLogo from '@/Components/ApplicationLogo';

interface AdminLayoutProps {
    header?: ReactNode;
}

interface NavItem {
    name: string;
    href: string;
    active: boolean;
    icon: LucideIcon;
}

/* Module-level sidebar: stable identity across renders (no remounts). */
function SidebarContent({
    navItems,
    userName,
    userRolesFormatted,
    onNavigate,
}: {
    navItems: NavItem[];
    userName?: string;
    userRolesFormatted?: string;
    onNavigate: () => void;
}) {
    return (
        <div className="flex flex-col h-full bg-slate-900 text-white font-sans">
            {/* Header / Brand */}
            <div className="h-16 lg:h-20 px-6 flex items-center justify-between border-b border-slate-800">
                <div className="flex items-center gap-3">
                    <ApplicationLogo
                        href={route('admin.dashboard')}
                        theme="light"
                        size="md"
                        showSubtitle={false}
                    />
                </div>

                <button
                    onClick={onNavigate}
                    className="lg:hidden p-1 text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Close navigation menu"
                >
                    <X className="h-5 w-5" />
                </button>
            </div>

            {/* Navigation Links */}
            <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto font-mono">
                <div className="space-y-1">
                    <p className="px-2 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-3">SaaS Administration</p>
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                onClick={onNavigate}
                                className={`group flex items-center justify-between px-3 py-2.5 text-xs transition-colors ${
                                    item.active
                                        ? 'bg-white/10 text-white font-bold border-l-2 border-white pl-2.5'
                                        : 'text-slate-400 font-medium hover:bg-slate-800/80 hover:text-white'
                                }`}
                            >
                                <div className="flex items-center gap-3 font-sans">
                                    <Icon className={`h-4 w-4 shrink-0 transition-colors ${item.active ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                                    <span>{item.name}</span>
                                </div>
                                {item.active && (
                                    <div className="h-1.5 w-1.5 bg-emerald-400" />
                                )}
                            </Link>
                        );
                    })}
                </div>
            </nav>

            {/* Admin Footer / Switch Back */}
            <div className="p-4 border-t border-slate-800 space-y-3 font-mono">
                <Link
                    href={route('dashboard')}
                    className="flex items-center gap-2 text-xs text-slate-400 hover:text-white px-3 py-2 border border-slate-800 hover:border-slate-700 bg-slate-800/40 transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Return to App</span>
                </Link>

                {userName && (
                    <div className="px-3 py-2 bg-slate-800/80 border border-slate-700">
                        <p className="text-xs font-bold text-slate-200 truncate font-sans">{userName}</p>
                        <p className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider truncate">{userRolesFormatted}</p>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function AdminLayout({ children, header }: PropsWithChildren<AdminLayoutProps>) {
    const { auth, flash } = usePage().props as any;
    const user = auth?.user;
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const permissions: string[] = user?.permissions ?? [];
    const permissionsKey = permissions.join(',');
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const can = (perm: string) => permissions.includes(perm);

    const navItems: NavItem[] = useMemo(
        () =>
            [
                {
                    name: 'Dashboard',
                    href: route('admin.dashboard'),
                    active: route().current('admin.dashboard'),
                    icon: LayoutDashboard,
                    visible: true,
                },
                {
                    name: 'User Management',
                    href: route('admin.users.index'),
                    active: route().current('admin.users.*'),
                    icon: Users,
                    visible: can('view-users'),
                },
                {
                    name: 'Subscriptions & Plans',
                    href: route('admin.subscriptions.index'),
                    active: route().current('admin.subscriptions.*'),
                    icon: CreditCard,
                    visible: can('manage-subscriptions'),
                },
                {
                    name: 'Audit Activity Logs',
                    href: route('admin.logs.index'),
                    active: route().current('admin.logs.*'),
                    icon: FileText,
                    visible: can('view-activity-logs'),
                },
                {
                    name: 'System Health',
                    href: route('admin.health.index'),
                    active: route().current('admin.health.*'),
                    icon: Activity,
                    visible: can('view-system-health'),
                },
                {
                    name: 'System Settings',
                    href: route('admin.settings.index'),
                    active: route().current('admin.settings.*'),
                    icon: Sliders,
                    visible: can('manage-settings'),
                },
            ]
                .filter((item) => item.visible)
                .map(({ visible: _visible, ...item }) => item),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [permissionsKey]
    );

    const userRolesFormatted = user?.roles && user.roles.length > 0 ? user.roles.join(', ') : 'Administrator';
    const closeMobileSidebar = () => setIsMobileSidebarOpen(false);

    return (
        <div className="min-h-screen bg-background text-slate-900 flex flex-col lg:flex-row font-sans antialiased">
            {/* Desktop Fixed Sidebar */}
            <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-64 bg-slate-900 border-r border-slate-800 z-30 text-white">
                <SidebarContent
                    navItems={navItems}
                    userName={user?.name}
                    userRolesFormatted={userRolesFormatted}
                    onNavigate={closeMobileSidebar}
                />
            </aside>

            {/* Mobile Slide-Over Sidebar Drawer */}
            <Dialog open={isMobileSidebarOpen} onClose={() => setIsMobileSidebarOpen(false)} className="relative z-50 lg:hidden">
                <DialogBackdrop className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" />
                <div className="fixed inset-0 overflow-hidden">
                    <div className="pointer-events-none fixed inset-y-0 left-0 flex max-w-full pr-10">
                        <DialogPanel className="pointer-events-auto w-screen max-w-xs bg-slate-900 shadow-2xl flex flex-col border-r-2 border-slate-800">
                            <DialogTitle className="sr-only">Admin Navigation Menu</DialogTitle>
                            <SidebarContent
                                navItems={navItems}
                                userName={user?.name}
                                userRolesFormatted={userRolesFormatted}
                                onNavigate={closeMobileSidebar}
                            />
                        </DialogPanel>
                    </div>
                </div>
            </Dialog>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 lg:pl-64 pb-20 lg:pb-8">
                <header className="sticky top-0 z-20 h-16 lg:h-20 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            onClick={() => setIsMobileSidebarOpen(true)}
                            className="lg:hidden p-2 text-slate-700 hover:text-slate-900 border border-slate-300 bg-white cursor-pointer"
                            aria-label="Open menu"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        {header && (
                            <div className="min-w-0">
                                <h1 className="font-serif text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate">{header}</h1>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-50 text-emerald-800 border border-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-pulse" />
                            SAAS ONLINE
                        </span>
                    </div>
                </header>

                {/* Flash Notifications */}
                {flash?.success && (
                    <div className="mx-4 sm:mx-6 lg:mx-8 xl:mx-12 mt-6 p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-mono font-bold uppercase tracking-wider">
                        ✔ {flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="mx-4 sm:mx-6 lg:mx-8 xl:mx-12 mt-6 p-3 bg-rose-50 border border-rose-300 text-rose-900 text-xs font-mono font-bold uppercase tracking-wider">
                        ✖ {flash.error}
                    </div>
                )}
                {flash?.info && (
                    <div className="mx-4 sm:mx-6 lg:mx-8 xl:mx-12 mt-6 p-3 bg-slate-100 border border-slate-300 text-slate-800 text-xs font-mono font-bold uppercase tracking-wider">
                        ℹ {flash.info}
                    </div>
                )}

                <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 xl:px-12 w-full max-w-[1600px] mx-auto">
                    {children}
                </main>
            </div>

            <ToastContainer />
        </div>
    );
}
