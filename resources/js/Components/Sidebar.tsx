import { Link } from '@inertiajs/react';
import {
    LayoutDashboard,
    Wallet,
    ArrowLeftRight,
    Target,
    BarChart3,
    User,
    Settings,
    LogOut
} from 'lucide-react';

const navigation = [
    { name: 'Dashboard', href: route('dashboard'), icon: LayoutDashboard, active: route().current('dashboard') },
    { name: 'Accounts', href: route('accounts.index'), icon: Wallet, active: route().current('accounts.*') },
    { name: 'Transactions', href: route('transactions.index'), icon: ArrowLeftRight, active: route().current('transactions.*') },
    { name: 'Goals', href: route('goals.index'), icon: Target, active: route().current('goals.*') },
    { name: 'Reports', href: route('reports.index'), icon: BarChart3, active: route().current('reports.*') },
];

export default function Sidebar() {
    return (
        <div className="flex h-full w-64 flex-col bg-white border-r border-slate-200">
            <div className="flex h-16 items-center px-6">
                <Link href="/" className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center text-white font-bold text-xl">
                        P
                    </div>
                    <span className="text-xl font-bold tracking-tight text-slate-900">PWMS</span>
                </Link>
            </div>

            <nav className="flex-1 space-y-1 px-3 py-4">
                {navigation.map((item) => (
                    <Link
                        key={item.name}
                        href={item.href}
                        className={`group flex items-center rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                            item.active
                                ? 'bg-primary/10 text-primary'
                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                    >
                        <item.icon
                            className={`mr-3 h-5 w-5 shrink-0 ${
                                item.active ? 'text-primary' : 'text-slate-400 group-hover:text-slate-500'
                            }`}
                        />
                        {item.name}
                    </Link>
                ))}
            </nav>

            <div className="border-t border-slate-200 p-4">
                <div className="space-y-1">
                    <Link
                        href={route('profile.edit')}
                        className="group flex items-center rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    >
                        <User className="mr-3 h-5 w-5 text-slate-400 group-hover:text-slate-500" />
                        Profile
                    </Link>
                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="group flex w-full items-center rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    >
                        <LogOut className="mr-3 h-5 w-5 text-slate-400 group-hover:text-slate-500" />
                        Log Out
                    </Link>
                </div>
            </div>
        </div>
    );
}
