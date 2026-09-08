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
        <nav className="lg:hidden fixed inset-x-0 bottom-0 z-50 bg-white border-t-2 border-slate-900 px-4 py-2 font-mono shadow-2xl">
            <div className="flex items-center justify-around max-w-md mx-auto">
                <Link
                    href={route('dashboard')}
                    className={`flex flex-col items-center gap-1 min-w-[56px] py-1 text-[10px] font-mono transition-colors ${
                        isRouteActive('dashboard', '/dashboard') ? 'text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>HOME</span>
                </Link>

                <Link
                    href={route('accounts.index')}
                    className={`flex flex-col items-center gap-1 min-w-[56px] py-1 text-[10px] font-mono transition-colors ${
                        isRouteActive('accounts.*', '/accounts') ? 'text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <Wallet className="h-4 w-4" />
                    <span>ACCOUNTS</span>
                </Link>

                {/* Central Action FAB */}
                <button
                    onClick={onOpenQuickAction}
                    type="button"
                    aria-label="Quick Action"
                    className="flex items-center justify-center h-10 w-10 bg-slate-900 text-white active:bg-slate-800 transition-colors -mt-4 border border-slate-900 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                    <Plus className="h-5 w-5" />
                </button>

                <Link
                    href={route('transactions.index')}
                    className={`flex flex-col items-center gap-1 min-w-[56px] py-1 text-[10px] font-mono transition-colors ${
                        isRouteActive('transactions.*', '/transactions') ? 'text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <ArrowLeftRight className="h-4 w-4" />
                    <span>LEDGER</span>
                </Link>

                <Link
                    href={route('goals.index')}
                    className={`flex flex-col items-center gap-1 min-w-[56px] py-1 text-[10px] font-mono transition-colors ${
                        isRouteActive('goals.*', '/goals') ? 'text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-900'
                    }`}
                >
                    <Target className="h-4 w-4" />
                    <span>GOALS</span>
                </Link>
            </div>
        </nav>
    );
}
