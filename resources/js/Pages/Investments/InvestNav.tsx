import { Link, usePage } from '@inertiajs/react';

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
                            className={`px-3 py-1.5 font-bold uppercase border transition-colors whitespace-nowrap shrink-0 ${
                                active
                                    ? 'border-slate-900 bg-slate-900 text-white'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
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
                    className="px-3 py-1.5 font-bold uppercase border border-amber-500 bg-amber-500/10 text-amber-800 hover:bg-amber-500 hover:text-white transition-colors whitespace-nowrap shrink-0 ml-auto"
                >
                    Print Tax Return PDF 📄
                </a>
            </div>
        </div>
    );
}
