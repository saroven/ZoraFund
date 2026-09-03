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
            // fallback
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
        <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-64 bg-slate-900 border-r border-slate-800 z-30 text-white font-sans">
            {/* Brand Header */}
            <div className="h-20 px-6 flex items-center justify-between border-b border-slate-800">
                <Link href={route('dashboard')} className="flex items-center gap-3 group">
                    <div className="h-8 w-8 bg-white text-slate-900 font-serif font-bold text-lg flex items-center justify-center rounded-xs tracking-tighter">
                        Z
                    </div>
                    <div>
                        <span className="font-serif text-lg font-bold tracking-tight text-white block">ZoraFund</span>
                        <span className="text-[10px] font-mono text-slate-400 tracking-widest uppercase block">Personal Treasury</span>
                    </div>
                </Link>
            </div>

            {/* Main Navigation */}
            <div className="flex-1 px-4 py-6 space-y-6 overflow-y-auto no-scrollbar">
                {/* Primary Action Button */}
                <div>
                    <button
                        onClick={onOpenQuickAction}
                        className="w-full py-2.5 px-4 bg-white hover:bg-slate-100 text-slate-900 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Quick Record</span>
                    </button>
                </div>

                <div className="space-y-1">
                    <p className="px-2 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-3">Navigation</p>
                    {navigation.map((item) => (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={`group flex items-center justify-between px-3 py-2.5 text-xs transition-all ${
                                item.active
                                    ? 'bg-white/10 text-white font-bold border-l-2 border-white pl-3'
                                    : 'text-slate-400 font-medium hover:bg-slate-800/80 hover:text-white'
                            }`}
                        >
                            <div className="flex items-center gap-3">
                                <item.icon
                                    className={`h-4 w-4 shrink-0 transition-colors ${
                                        item.active ? 'text-white' : 'text-slate-400 group-hover:text-white'
                                    }`}
                                />
                                <span>{item.name}</span>
                            </div>
                            {item.active && (
                                <div className="h-1.5 w-1.5 bg-emerald-400" />
                            )}
                        </Link>
                    ))}
                </div>

                {/* Account / Profile links */}
                <div className="space-y-1 pt-4 border-t border-slate-800">
                    <p className="px-2 text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-3">Account</p>
                    <Link
                        href={route('profile.edit')}
                        className={`group flex items-center justify-between px-3 py-2.5 text-xs transition-all ${
                            isProfileActive
                                ? 'bg-white/10 text-white font-bold border-l-2 border-white pl-3'
                                : 'text-slate-400 font-medium hover:bg-slate-800/80 hover:text-white'
                        }`}
                    >
                        <div className="flex items-center gap-3">
                            <User className={`h-4 w-4 shrink-0 transition-colors ${isProfileActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                            <span>Profile & Security</span>
                        </div>
                        {isProfileActive && (
                            <div className="h-1.5 w-1.5 bg-emerald-400" />
                        )}
                    </Link>
                </div>
            </div>

            {/* Footer / Log out */}
            <div className="p-4 border-t border-slate-800">
                <Link
                    href={route('logout')}
                    method="post"
                    as="button"
                    className="w-full flex items-center gap-3 px-3 py-2 text-xs font-mono text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
                >
                    <LogOut className="h-4 w-4 text-slate-400 hover:text-rose-400" />
                    <span>Sign Out</span>
                </Link>
            </div>
        </aside>
    );
}
