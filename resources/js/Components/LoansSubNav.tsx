import { Link, router } from '@inertiajs/react';
import { CreditCard, Handshake, Users } from 'lucide-react';
import { MotionSegmentedControl } from '@/Components/Motion/MotionSegmentedControl';

interface Props {
    active: 'debts' | 'lendings' | 'contacts';
}

export default function LoansSubNav({ active }: Props) {
    const tabs = [
        {
            key: 'debts' as const,
            label: 'Money I Owe',
            href: route('debts.index'),
            icon: <CreditCard className="h-3.5 w-3.5" />,
        },
        {
            key: 'lendings' as const,
            label: 'Money I Lent',
            href: route('lendings.index'),
            icon: <Handshake className="h-3.5 w-3.5" />,
        },
        {
            key: 'contacts' as const,
            label: 'People',
            href: route('contacts.index'),
            icon: <Users className="h-3.5 w-3.5" />,
        },
    ];

    return (
        <div className="flex items-center overflow-x-auto pb-1 no-scrollbar">
            <MotionSegmentedControl
                layoutId="loans-subnav-pill"
                value={active}
                options={tabs}
                onChange={(key) => {
                    const target = tabs.find((t) => t.key === key);
                    if (target && key !== active) {
                        router.visit(target.href);
                    }
                }}
            />
        </div>
    );
}
