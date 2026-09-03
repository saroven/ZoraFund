import { Link, usePage } from '@inertiajs/react';
import {
    LayoutDashboard,
    Wallet,
    ArrowLeftRight,
    Target,
    Plus
} from 'lucide-react';

interface Props {
    onOpenQuickAction: () => void;
}

export default function MobileBottomNav({ onOpenQuickAction }: Props) {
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

    return (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-2 shadow-lg">
            <div className="flex items-center justify-around max-w-md mx-auto">
                <Link
                    href={route('dashboard')}
                    className={`flex flex-col items-center gap-1 min-w-[56px] py-1 text-[11px] font-medium transition-colors ${
                        isRouteActive('dashboard', '/dashboard') ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <LayoutDashboard className="h-5 w-5" />
                    <span>Home</span>
                </Link>

                <Link
                    href={route('accounts.index')}
                    className={`flex flex-col items-center gap-1 min-w-[56px] py-1 text-[11px] font-medium transition-colors ${
                        isRouteActive('accounts.*', '/accounts') ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <Wallet className="h-5 w-5" />
                    <span>Accounts</span>
                </Link>

                {/* Central Action FAB */}
                <button
                    onClick={onOpenQuickAction}
                    type="button"
                    aria-label="Quick Action"
                    className="flex items-center justify-center h-12 w-12 rounded-full bg-slate-900 text-white shadow-md active:scale-95 transition-transform -mt-5 border-4 border-white cursor-pointer"
                >
                    <Plus className="h-6 w-6" />
                </button>

                <Link
                    href={route('transactions.index')}
                    className={`flex flex-col items-center gap-1 min-w-[56px] py-1 text-[11px] font-medium transition-colors ${
                        isRouteActive('transactions.*', '/transactions') ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <ArrowLeftRight className="h-5 w-5" />
                    <span>Activity</span>
                </Link>

                <Link
                    href={route('goals.index')}
                    className={`flex flex-col items-center gap-1 min-w-[56px] py-1 text-[11px] font-medium transition-colors ${
                        isRouteActive('goals.*', '/goals') ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <Target className="h-5 w-5" />
                    <span>Goals</span>
                </Link>
            </div>
        </nav>
    );
}
