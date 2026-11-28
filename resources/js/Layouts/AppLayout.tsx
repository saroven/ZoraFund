import { usePage, Link } from '@inertiajs/react';
import { PropsWithChildren, ReactNode, useState } from 'react';
import { Bell, Plus, Menu } from 'lucide-react';
import SidebarDock from '@/Components/Navigation/SidebarDock';
import MobileBottomNav from '@/Components/Navigation/MobileBottomNav';
import QuickActionModal, { QuickActionType } from '@/Components/QuickActionModal';
import NotificationDrawer from '@/Components/Navigation/NotificationDrawer';
import ToastContainer from '@/Components/ToastContainer';
import ApplicationLogo from '@/Components/ApplicationLogo';
import QuickSearch from '@/Components/Navigation/QuickSearch';
import { MotionFadeIn } from '@/Components/Motion/MotionPrimitives';

interface AppLayoutProps {
    header?: ReactNode;
}

export default function AppLayout({ children, header }: PropsWithChildren<AppLayoutProps>) {
    const { auth, unreadInsightsCount = 0, unreadNotificationsCount = 0, system_settings } = usePage().props as any;
    const user = auth?.user;
    const totalUnread = (unreadInsightsCount || 0) + (unreadNotificationsCount || 0);

    const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
    const [quickActionTab, setQuickActionTab] = useState<QuickActionType>('expense');
    const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
    const [isBannerDismissed, setIsBannerDismissed] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
        if (typeof window === 'undefined') return false;
        return window.localStorage.getItem('zorafund_sidebar_collapsed') === '1';
    });

    const toggleSidebarCollapse = () => {
        setSidebarCollapsed((prev) => {
            const next = !prev;
            try {
                window.localStorage.setItem('zorafund_sidebar_collapsed', next ? '1' : '0');
            } catch {
                /* ignore storage errors */
            }
            return next;
        });
    };

    const handleOpenQuickAction = (type: QuickActionType = 'expense') => {
        setQuickActionTab(type);
        setIsQuickActionOpen(true);
    };

    return (
        <div className="min-h-screen bg-background text-slate-900 flex flex-col lg:flex-row font-sans antialiased">
            {/* Navigation Dock (Desktop + Mobile Slide-over Drawer) */}
            <SidebarDock
                isMobileOpen={isMobileSidebarOpen}
                onMobileClose={() => setIsMobileSidebarOpen(false)}
                collapsed={sidebarCollapsed}
                onToggleCollapse={toggleSidebarCollapse}
            />

            {/* Main Wrapper */}
            <div className={`flex-1 flex flex-col min-w-0 pb-20 lg:pb-8 transition-[padding] duration-200 ${sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
                {/* Global Announcement Banner */}
                {system_settings?.announcement_enabled && !isBannerDismissed && (
                    <div className={`px-4 py-2 text-xs font-sans border-b flex items-center justify-between gap-2 transition-all ${
                        system_settings.announcement_type === 'warning' ? 'bg-amber-50 text-amber-900 border-amber-300' :
                        system_settings.announcement_type === 'danger' ? 'bg-rose-50 text-rose-900 border-rose-300' :
                        system_settings.announcement_type === 'success' ? 'bg-emerald-50 text-emerald-900 border-emerald-300' :
                        'bg-slate-900 text-white border-slate-900'
                    }`}>
                        <div className="flex items-center gap-2 mx-auto min-w-0">
                            <span className="font-medium">{system_settings.announcement_text}</span>
                        </div>
                        {system_settings.announcement_dismissible && (
                            <button
                                type="button"
                                onClick={() => setIsBannerDismissed(true)}
                                className="shrink-0 font-mono text-[10px] uppercase font-bold border border-current px-1.5 py-0.5 opacity-80 hover:opacity-100 cursor-pointer"
                            >
                                Dismiss [X]
                            </button>
                        )}
                    </div>
                )}

                {/* Top Command Header */}
                <header className="sticky top-0 z-20 h-16 lg:h-20 bg-white border-b border-slate-200 px-3 sm:px-6 lg:px-8 flex items-center justify-between">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                        <button
                            onClick={() => setIsMobileSidebarOpen(true)}
                            className="lg:hidden p-2 rounded-lg text-slate-700 hover:text-slate-900 border border-slate-200 bg-white cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 shrink-0"
                            aria-label="Open sidebar menu"
                        >
                            <Menu className="h-4 w-4 sm:h-5 sm:w-5" />
                        </button>
                        <ApplicationLogo 
                            href={route('dashboard')} 
                            theme="dark" 
                            size="sm" 
                            className="lg:hidden shrink-0" 
                        />
                        {header && (
                            <div className="hidden sm:block min-w-0">
                                <h1 className="font-serif text-lg sm:text-xl font-bold text-slate-900 tracking-tight truncate">{header}</h1>
                            </div>
                        )}
                    </div>

                    {/* Right utilities: Search, Quick Entry button, Notifications, Profile */}
                    <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 shrink-0">
                        <QuickSearch />

                        <button
                            onClick={() => handleOpenQuickAction('expense')}
                            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 lg:px-4 lg:py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800 text-xs font-mono font-bold uppercase tracking-wider transition-all active:scale-[0.98] shadow-xs cursor-pointer shrink-0"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Quick Entry</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsNotificationDrawerOpen(true)}
                            className="relative p-2 text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                            aria-label={totalUnread > 0 ? `Insights & Notifications Drawer (${totalUnread} unread)` : 'Insights & Notifications Drawer'}
                        >
                            <Bell className="h-4 w-4" />
                            {totalUnread > 0 && (
                                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 bg-slate-900 text-white font-mono text-[10px] font-bold flex items-center justify-center border border-white">
                                    {totalUnread}
                                </span>
                            )}
                        </button>

                        <div className="h-5 w-px bg-slate-200 hidden sm:block" />

                        {user && (
                            <Link href={route('profile.edit')} className="flex items-center gap-2 sm:gap-2.5 group shrink-0">
                                {user.avatar_url ? (
                                    <img
                                        src={user.avatar_url}
                                        alt="Profile photo"
                                        className="h-8 w-8 rounded-xs object-cover border border-slate-300"
                                    />
                                ) : (
                                    <div className="h-8 w-8 rounded-xs bg-slate-100 text-slate-900 font-serif font-bold flex items-center justify-center text-xs border border-slate-300 group-hover:bg-slate-900 group-hover:text-white transition-all">
                                        {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                                    </div>
                                )}
                                <div className="hidden md:block text-left">
                                    <p className="text-xs font-bold text-slate-900 line-clamp-1">{user.name}</p>
                                    <p className="text-[10px] font-mono text-slate-500 line-clamp-1">{user.email}</p>
                                </div>
                            </Link>
                        )}
                    </div>
                </header>

                {/* Main Page Body */}
                <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 xl:px-12 w-full max-w-[1600px] mx-auto">
                    <MotionFadeIn y={6}>{children}</MotionFadeIn>
                </main>
            </div>

            {/* Native Mobile Bottom Navigation */}
            <MobileBottomNav onOpenQuickAction={() => handleOpenQuickAction('expense')} />

            {/* Universal Quick Action Modal */}
            <QuickActionModal
                isOpen={isQuickActionOpen}
                onClose={() => setIsQuickActionOpen(false)}
                initialTab={quickActionTab}
            />

            {/* Notification Drawer Panel */}
            <NotificationDrawer
                isOpen={isNotificationDrawerOpen}
                onClose={() => setIsNotificationDrawerOpen(false)}
            />

            {/* Global Toast Banner Container */}
            <ToastContainer />
        </div>
    );
}
