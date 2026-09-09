import { usePage, Link } from '@inertiajs/react';
import { PropsWithChildren, ReactNode } from 'react';
import { LayoutDashboard, Users, ShieldAlert, ArrowLeft, LogOut } from 'lucide-react';
import ToastContainer from '@/Components/ToastContainer';

interface AdminLayoutProps {
    header?: ReactNode;
}

export default function AdminLayout({ children, header }: PropsWithChildren<AdminLayoutProps>) {
    const { auth, flash } = usePage().props as any;
    const user = auth?.user;

    const navItems = [
        {
            name: 'Dashboard',
            href: route('admin.dashboard'),
            active: route().current('admin.dashboard'),
            icon: LayoutDashboard,
        },
        {
            name: 'User Management',
            href: route('admin.users.index'),
            active: route().current('admin.users.*'),
            icon: Users,
        },
    ];

    return (
        <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans antialiased">
            {/* Admin Sidebar */}
            <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0">
                {/* Header / Brand */}
                <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-800">
                    <ShieldAlert className="h-6 w-6 text-amber-500" />
                    <div>
                        <h2 className="font-mono text-sm font-bold tracking-wider text-white uppercase">PWMS Owner</h2>
                        <p className="text-[10px] text-slate-400 font-mono">SaaS Control Center</p>
                    </div>
                </div>

                {/* Navigation Links */}
                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium transition-colors ${
                                    item.active
                                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                                }`}
                            >
                                <Icon className="h-4 w-4 shrink-0" />
                                <span>{item.name}</span>
                            </Link>
                        );
                    })}
                </nav>

                {/* Admin Footer / Switch Back */}
                <div className="p-4 border-t border-slate-800 space-y-2">
                    <Link
                        href={route('dashboard')}
                        className="flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-white px-3 py-2 rounded-md hover:bg-slate-800 transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Return to App</span>
                    </Link>

                    {user && (
                        <div className="px-3 py-2 bg-slate-800/50 rounded-md border border-slate-800">
                            <p className="text-xs font-bold text-slate-200 truncate">{user.name}</p>
                            <p className="text-[10px] font-mono text-amber-400 uppercase truncate">
                                {user.roles && user.roles.length > 0 ? user.roles.join(', ') : 'Admin'}
                            </p>
                        </div>
                    )}
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0">
                <header className="h-16 bg-slate-900/80 backdrop-blur border-b border-slate-800 px-8 flex items-center justify-between sticky top-0 z-10">
                    <h1 className="font-mono text-base font-bold text-white tracking-tight">{header}</h1>

                    <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            System Active
                        </span>
                    </div>
                </header>

                {/* Flash Notifications */}
                {flash?.success && (
                    <div className="mx-8 mt-4 p-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono rounded">
                        {flash.success}
                    </div>
                )}
                {flash?.error && (
                    <div className="mx-8 mt-4 p-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-mono rounded">
                        {flash.error}
                    </div>
                )}

                <main className="flex-1 p-8 max-w-[1600px] w-full mx-auto">
                    {children}
                </main>
            </div>

            <ToastContainer />
        </div>
    );
}
