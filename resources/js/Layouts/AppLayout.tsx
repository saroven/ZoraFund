import { usePage, Link } from '@inertiajs/react';
import { PropsWithChildren, ReactNode, useState } from 'react';
import { Bell, Search, Plus, Menu } from 'lucide-react';
import SidebarDock from '@/Components/Navigation/SidebarDock';
import MobileBottomNav from '@/Components/Navigation/MobileBottomNav';
import QuickActionModal, { QuickActionType } from '@/Components/QuickActionModal';
import NotificationDrawer from '@/Components/Navigation/NotificationDrawer';
import ToastContainer from '@/Components/ToastContainer';

interface AppLayoutProps {
    header?: ReactNode;
    onQuickAction?: (type?: QuickActionType) => void;
}

export default function AppLayout({ children, header }: PropsWithChildren<AppLayoutProps>) {
    const { auth, unreadInsightsCount = 0 } = usePage().props as any;
    const user = auth?.user;

    const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
    const [quickActionTab, setQuickActionTab] = useState<QuickActionType>('expense');
    const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);
    const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

    const handleOpenQuickAction = (type: QuickActionType = 'expense') => {
        setQuickActionTab(type);
        setIsQuickActionOpen(true);
    };

    return (
        <div className="min-h-screen bg-background text-slate-900 flex flex-col lg:flex-row font-sans antialiased">
            {/* Navigation Dock (Desktop + Mobile Slide-over Drawer) */}
            <SidebarDock
                onOpenQuickAction={() => handleOpenQuickAction('expense')}
                isMobileOpen={isMobileSidebarOpen}
                onMobileClose={() => setIsMobileSidebarOpen(false)}
            />

            {/* Main Wrapper */}
            <div className="flex-1 flex flex-col min-w-0 lg:pl-64 pb-20 lg:pb-8">
                {/* Top Command Header */}
                <header className="sticky top-0 z-20 h-20 bg-white/90 backdrop-blur-xs border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setIsMobileSidebarOpen(true)}
                            className="lg:hidden p-2 text-slate-700 hover:text-slate-900 border border-slate-300 bg-white cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900"
                            aria-label="Open sidebar menu"
                        >
                            <Menu className="h-5 w-5" />
                        </button>
                        <Link href={route('dashboard')} className="flex items-center gap-2 lg:hidden">
                            <div className="h-8 w-8 bg-slate-900 flex items-center justify-center text-white font-serif font-bold text-sm">
                                Z
                            </div>
                            <span className="font-serif font-bold text-slate-900 text-base tracking-tight">ZoraFund</span>
                        </Link>
                        {header && (
                            <div className="hidden sm:block">
                                <h1 className="font-serif text-lg sm:text-xl font-bold text-slate-900 tracking-tight">{header}</h1>
                            </div>
                        )}
                    </div>

                    {/* Right utilities: Search, Quick Action button, Notifications, Profile */}
                    <div className="flex items-center gap-3 sm:gap-4">
                        <div className="relative hidden md:block">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Search transactions, accounts..."
                                aria-label="Search transactions, accounts..."
                                className="h-9 w-56 lg:w-64 border border-slate-200 bg-background pl-9 pr-3 text-xs focus:bg-white focus:border-slate-900 transition-colors placeholder:text-slate-400 outline-none font-sans"
                            />
                        </div>

                        <button
                            onClick={() => handleOpenQuickAction('expense')}
                            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold uppercase tracking-wider transition-colors shadow-xs cursor-pointer"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Quick Entry</span>
                        </button>

                        <button
                            onClick={() => setIsNotificationDrawerOpen(true)}
                            className="relative p-2 text-slate-500 hover:text-slate-900 rounded-none hover:bg-slate-100 transition-colors cursor-pointer"
                            aria-label="Insights & Notifications Drawer"
                        >
                            <Bell className="h-4 w-4 text-slate-700" />
                            {unreadInsightsCount > 0 && (
                                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 bg-slate-900 text-white font-mono text-[9px] font-bold flex items-center justify-center border border-white">
                                    {unreadInsightsCount}
                                </span>
                            )}
                        </button>

                        <div className="h-5 w-px bg-slate-200 hidden sm:block" />

                        {user && (
                            <Link href={route('profile.edit')} className="flex items-center gap-2.5 group">
                                <div className="h-8 w-8 rounded-xs bg-slate-100 text-slate-900 font-serif font-bold flex items-center justify-center text-xs border border-slate-300 group-hover:bg-slate-900 group-hover:text-white transition-all">
                                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                                </div>
                                <div className="hidden md:block text-left">
                                    <p className="text-xs font-bold text-slate-900 group-hover:text-slate-900 transition-colors line-clamp-1">{user.name}</p>
                                    <p className="text-[10px] font-mono text-slate-500 line-clamp-1">{user.email}</p>
                                </div>
                            </Link>
                        )}
                    </div>
                </header>

                {/* Main Page Body */}
                <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 xl:px-12 w-full max-w-[1600px] mx-auto">
                    {children}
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
