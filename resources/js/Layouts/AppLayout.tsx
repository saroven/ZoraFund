import { usePage, Link } from '@inertiajs/react';
import { PropsWithChildren, ReactNode, useState } from 'react';
import { Bell, Search, Plus } from 'lucide-react';
import SidebarDock from '@/Components/Navigation/SidebarDock';
import MobileBottomNav from '@/Components/Navigation/MobileBottomNav';
import QuickActionModal, { QuickActionType } from '@/Components/QuickActionModal';
import NotificationDrawer from '@/Components/Navigation/NotificationDrawer';

interface AppLayoutProps {
    header?: ReactNode;
    onQuickAction?: (type?: QuickActionType) => void;
}

export default function AppLayout({ children, header }: PropsWithChildren<AppLayoutProps>) {
    const { auth, unreadInsightsCount = 0 } = usePage().props as any;
    const user = auth?.user;

    const [isQuickActionOpen, setIsQuickActionOpen] = useState(false);
    const [quickActionTab, setQuickActionTab] = useState<QuickActionType>('transfer');
    const [isNotificationDrawerOpen, setIsNotificationDrawerOpen] = useState(false);

    const handleOpenQuickAction = (type: QuickActionType = 'transfer') => {
        setQuickActionTab(type);
        setIsQuickActionOpen(true);
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row font-sans antialiased selection:bg-indigo-500/10 selection:text-indigo-600">
            {/* Desktop Navigation Dock */}
            <SidebarDock onOpenQuickAction={() => handleOpenQuickAction('transfer')} />

            {/* Main Wrapper */}
            <div className="flex-1 flex flex-col min-w-0 lg:pl-64 pb-20 lg:pb-8">
                {/* Top Command Header */}
                <header className="sticky top-0 z-20 h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Link href={route('dashboard')} className="lg:hidden flex items-center gap-2">
                            <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-black text-sm">
                                P
                            </div>
                            <span className="font-bold text-slate-900 text-sm tracking-tight">PWMS</span>
                        </Link>
                        {header && (
                            <div className="hidden sm:block">
                                <h1 className="text-base font-bold text-slate-900 tracking-tight">{header}</h1>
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
                                className="h-9 w-64 rounded-xl border border-slate-200 bg-slate-50/80 pl-9 pr-3 text-xs focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-slate-400"
                            />
                        </div>

                        <button
                            onClick={() => handleOpenQuickAction('transfer')}
                            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold transition-all shadow-xs cursor-pointer"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Action</span>
                        </button>

                        <button
                            onClick={() => setIsNotificationDrawerOpen(true)}
                            className="relative p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                            aria-label="Insights & Notifications Drawer"
                        >
                            <Bell className="h-4 w-4" />
                            {unreadInsightsCount > 0 && (
                                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white"></span>
                            )}
                        </button>

                        <div className="h-5 w-px bg-slate-200 hidden sm:block" />

                        {user && (
                            <Link href={route('profile.edit')} className="flex items-center gap-2.5 group">
                                <div className="h-8 w-8 rounded-full bg-indigo-50 text-indigo-600 font-bold flex items-center justify-center text-xs border border-indigo-100 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                    {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                                </div>
                                <div className="hidden md:block text-left">
                                    <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-1">{user.name}</p>
                                    <p className="text-[10px] font-medium text-slate-400 line-clamp-1">{user.email}</p>
                                </div>
                            </Link>
                        )}
                    </div>
                </header>

                {/* Main Page Body */}
                <main className="flex-1 py-5 px-4 sm:px-6 lg:px-8 w-full">
                    {children}
                </main>
            </div>

            {/* Native Mobile Bottom Navigation */}
            <MobileBottomNav onOpenQuickAction={() => handleOpenQuickAction('transfer')} />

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
        </div>
    );
}
