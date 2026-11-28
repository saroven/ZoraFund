import { Link } from '@inertiajs/react';
import { CreditCard, Handshake, Users } from 'lucide-react';

interface Props {
    active: 'debts' | 'lendings' | 'contacts';
}

export default function LoansSubNav({ active }: Props) {
    const tabs = [
        {
            key: 'debts',
            label: 'Money I Owe',
            href: route('debts.index'),
            icon: CreditCard,
        },
        {
            key: 'lendings',
            label: 'Money I Lent',
            href: route('lendings.index'),
            icon: Handshake,
        },
        {
            key: 'contacts',
            label: 'People',
            href: route('contacts.index'),
            icon: Users,
        },
    ] as const;

    return (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs scrollbar-none flex-nowrap">
            {tabs.map((tab) => {
                const isActive = active === tab.key;
                return (
                    <Link
                        key={tab.key}
                        href={tab.href}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                            isActive
                                ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                        }`}
                    >
                        <tab.icon className="h-3.5 w-3.5" />
                        <span>{tab.label}</span>
                    </Link>
                );
            })}
        </div>
    );
}
