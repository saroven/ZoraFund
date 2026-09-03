import { Link, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    Wallet,
    ArrowLeftRight,
    Target,
    BarChart3,
    User,
    LogOut,
    Plus
} from 'lucide-react';

interface Props {
    onOpenQuickAction: () => void;
}

export default function SidebarDock({ onOpenQuickAction }: Props) {
    const { url } = usePage();

    const isRouteActive = (routePattern: string, pathPrefix: string) => {
        try {
            if (typeof route !== 'undefined' && route().current(routePattern)) {
                return true;
            }
        } catch (e) {
            // fallback to URL matching
        }
        if (pathPrefix === '/dashboard') {
            return url === '/dashboard' || url === '/';
        }
        return url.startsWith(pathPrefix);
    };

    const navigation = [
        {
            name: 'Dashboard',
            href: route('dashboard'),
            icon: LayoutDashboard,
            active: isRouteActive('dashboard', '/dashboard')
        },
        {
            name: 'Accounts',
            href: route('accounts.index'),
            icon: Wallet,
            active: isRouteActive('accounts.*', '/accounts')
        },
        {
            name: 'Transactions',
            href: route('transactions.index'),
            icon: ArrowLeftRight,
            active: isRouteActive('transactions.*', '/transactions')
        },
        {
            name: 'Goals',
            href: route('goals.index'),
            icon: Target,
            active: isRouteActive('goals.*', '/goals')
        },
        {
            name: 'Reports',
            href: route('reports.index'),
            icon: BarChart3,
            active: isRouteActive('reports.*', '/reports')
        },
    ];

    const isProfileActive = isRouteActive('profile.*', '/profile');

    return (
        <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-64 bg-slate-900 border-r border-slate-800 z-30 text-white">
            {/* Brand Header */}
            <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800/80">
                <Link href={route('dashboard')} className="flex items-center gap-3 group">
                    <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-500 flex items-center justify-center text-white font-black text-lg shadow-xs group-hover:scale-105 transition-transform">
                        Z
                    </div>
                    <div>
                        <span className="text-base font-bold tracking-tight text-white block">ZoraFund</span>
                        <span className="text-[10px] font-semibold text-indigo-400 tracking-wider uppercase block">Personal Wealth</span>
                    </div>
                </Link>
            </div>

            {/* Main Navigation */}
            <div className="flex-1 px-3 py-6 space-y-6 overflow-y-auto no-scrollbar">
                {/* Primary Action Button */}
                <div className="px-2">
                    <button
                        onClick={onOpenQuickAction}
                        className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow-indigo-500/20 active:scale-[0.98] cursor-pointer"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Quick Action</span>
                    </button>
                </div>

                <div className="space-y-1">
                    <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Navigation</p>
                    {navigation.map((item) => (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs transition-all ${
                                item.active
                                    ? 'bg-indigo-600/20 text-indigo-400 font-bold border-l-2 border-indigo-500 pl-3'
                                    : 'text-slate-400 font-semibold hover:bg-slate-800/60 hover:text-slate-200'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <item.icon
                                    className={`h-4 w-4 shrink-0 transition-colors ${
                                        item.active ? 'text-indigo-400' : 'text-slate-400 group-hover:text-slate-200'
                                    }`}
                                />
                                <span>{item.name}</span>
                            </div>
                            {item.active && (
                                <div className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                            )}
                        </Link>
                    ))}
                </div>

                {/* Account / Profile links */}
                <div className="space-y-1 pt-4 border-t border-slate-800/60">
                    <p className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Account</p>
                    <Link
                        href={route('profile.edit')}
                        className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs transition-all ${
                            isProfileActive
                                ? 'bg-indigo-600/20 text-indigo-400 font-bold border-l-2 border-indigo-500 pl-3'
                                : 'text-slate-400 font-semibold hover:bg-slate-800/60 hover:text-slate-200'
                        }`}
                    >
                        <div className="flex items-center gap-3">
                            <User className={`h-4 w-4 shrink-0 transition-colors ${isProfileActive ? 'text-indigo-400' : 'text-slate-400 group-hover:text-slate-200'}`} />
                            <span>Profile & Security</span>
                        </div>
                        {isProfileActive && (
                            <div className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                        )}
                    </Link>
                </div>
            </div>

            {/* Footer / Log out */}
            <div className="p-4 border-t border-slate-800/80">
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium text-slate-400 hover:bg-rose-500/10 hover:text-rose-400 transition-colors cursor-pointer"
                >
                    <LogOut className="h-4 w-4 text-slate-400 hover:text-rose-400" />
                    <span>Sign Out</span>
                </Link>
            </div>
        </aside>
    );
}
