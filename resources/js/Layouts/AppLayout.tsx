import Sidebar from '@/Components/Sidebar';
import { usePage } from '@inertiajs/react';
import { PropsWithChildren, ReactNode, useState } from 'react';
import { Menu, X, Bell, Search } from 'lucide-react';

interface AppLayoutProps {
    header?: ReactNode;
}

export default function AppLayout({ children, header }: PropsWithChildren<AppLayoutProps>) {
    const user = usePage().props.auth.user;
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    return (
        <div className="flex min-h-screen bg-slate-50">
            {/* Sidebar Desktop */}
            <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:w-64">
                <Sidebar />
            </aside>

            {/* Main Content */}
            <div className="flex flex-col flex-1 lg:pl-64">
                {/* Top Header */}
                <header className="sticky top-0 z-10 flex h-16 bg-white/80 backdrop-blur-md border-b border-slate-200">
                    <div className="flex flex-1 items-center justify-between px-4 sm:px-6 lg:px-8">
                        <div className="flex items-center gap-4">
                            <button
                                type="button"
                                className="lg:hidden -m-2.5 p-2.5 text-slate-700"
                                onClick={() => setIsSidebarOpen(true)}
                            >
                                <Menu className="h-6 w-6" />
                            </button>
                            {header && (
                                <h1 className="text-xl font-semibold text-slate-900 hidden sm:block">
                                    {header}
                                </h1>
                            )}
                        </div>

                        <div className="flex items-center gap-4 sm:gap-6">
                            <div className="relative hidden md:block">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search..."
                                    className="h-10 w-64 rounded-xl border-slate-200 bg-slate-50 pl-10 text-sm focus:border-primary focus:ring-primary"
                                />
                            </div>
                            <button className="relative p-2 text-slate-400 hover:text-slate-600">
                                <Bell className="h-6 w-6" />
                                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-danger border-2 border-white"></span>
                            </button>
                            <div className="flex items-center gap-3 border-l border-slate-200 pl-4 sm:pl-6">
                                <div className="text-right hidden sm:block">
                                    <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                                    <p className="text-xs text-slate-500">{user.email}</p>
                                </div>
                                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold">
                                    {user.name.charAt(0)}
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
                    {children}
                </main>
            </div>

            {/* Sidebar Mobile Overlay */}
            {isSidebarOpen && (
                <div className="fixed inset-0 z-40 lg:hidden">
                    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)} />
                    <div className="fixed inset-y-0 left-0 w-64 z-50">
                        <Sidebar />
                        <button
                            className="absolute top-4 right-4 p-2 text-slate-700 lg:hidden"
                            onClick={() => setIsSidebarOpen(false)}
                        >
                            <X className="h-6 w-6" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
