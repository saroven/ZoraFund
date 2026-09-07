import { Link, usePage } from '@inertiajs/react';
import { FileText } from 'lucide-react';

const tabs = [
    { name: 'Overview', href: 'investments.index', prefix: '/investments', exact: true },
    { name: 'Holdings', href: 'investments.holdings', prefix: '/investments/holdings', exact: true },
    { name: 'Trades', href: 'investments.trades', prefix: '/investments/trades', exact: true },
    { name: 'Income & IPO', href: 'investments.income', prefix: '/investments/income', exact: true },
    { name: 'Fixed Income', href: 'investments.fixed', prefix: '/investments/fixed', exact: true },
    { name: 'Import', href: 'investments.import', prefix: '/investments/import', exact: true },
    { name: 'Settings', href: 'investments.settings', prefix: '/investments/settings', exact: true },
];

export default function InvestNav() {
    const { url } = usePage();
    const path = url.split('?')[0];

    return (
        <div className="border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs scrollbar-none flex-nowrap">
                {tabs.map((t) => {
                    const active = t.exact ? path === t.prefix : path.startsWith(t.prefix);
                    return (
                        <Link
                            key={t.name}
                            href={route(t.href)}
                            className={`px-3 py-1.5 font-bold uppercase border-2 border-slate-900 transition-colors whitespace-nowrap shrink-0 ${
                                active
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-white text-slate-700 hover:bg-slate-100'
                            }`}
                        >
                            {t.name}
                        </Link>
                    );
                })}
                <a
                    href={route('investments.tax-statement')}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 font-bold uppercase border-2 border-slate-900 bg-amber-400 text-slate-900 hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 ml-auto shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] inline-flex items-center gap-1.5"
                >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Print Tax Return PDF</span>
                </a>
            </div>
        </div>
    );
}
