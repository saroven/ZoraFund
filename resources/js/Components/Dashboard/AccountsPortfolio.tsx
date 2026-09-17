import { memo, useMemo } from 'react';
import { Link } from '@inertiajs/react';
import { Plus, Banknote, Building2, CreditCard, Smartphone } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { WidgetEmpty, WidgetRow, WidgetShell } from '@/Components/Dashboard/WidgetParts';
import type { AccountSummaryItem } from '@/types/dashboard';

interface Props {
    accountsSummary?: AccountSummaryItem[];
}

function getAccountIcon(type: unknown) {
    switch (String(type ?? '').toLowerCase()) {
        case 'bank':
            return Building2;
        case 'wallet':
            return Smartphone;
        case 'credit':
            return CreditCard;
        default:
            return Banknote;
    }
}

function AccountsPortfolio({ accountsSummary = [] }: Props) {
    const { format, formatNullable } = useCurrency();
    const totalPortfolio = useMemo(
        () => accountsSummary.reduce((acc, curr) => acc + (Number(curr.total_balance) || 0), 0),
        [accountsSummary]
    );

    return (
        <WidgetShell eyebrow="ASSET BREAKDOWN" title="Accounts Portfolio" actionHref={route('accounts.index')}>
            {accountsSummary.length === 0 ? (
                <WidgetEmpty
                    message="No linked accounts yet."
                    actionLabel="Link Account"
                    actionHref={route('accounts.index')}
                />
            ) : (
                <div className="space-y-3">
                    {accountsSummary.map((acc, idx) => (
                        <WidgetRow
                            key={`${acc?.type ?? 'unknown'}-${idx}`}
                            icon={getAccountIcon(acc?.type)}
                            label={<span className="capitalize">{acc?.type ?? 'Unknown'} Accounts</span>}
                            meta={`${acc?.count ?? 0} active ${(acc?.count ?? 0) === 1 ? 'account' : 'accounts'}`}
                            value={formatNullable(acc?.total_balance)}
                        />
                    ))}
                </div>
            )}

            <div className="mt-5 pt-4 border-t border-slate-200">
                <div className="flex items-center justify-between text-xs font-mono mb-3">
                    <span className="text-slate-500 uppercase">Liquid Portfolio Total</span>
                    <span className="font-bold text-slate-900 tabular-nums">{format(totalPortfolio)}</span>
                </div>
                <Link
                    href={route('accounts.index')}
                    className="w-full py-2.5 px-3 border border-slate-900 hover:bg-slate-900 hover:text-white text-slate-900 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
                >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add New Account</span>
                </Link>
            </div>
        </WidgetShell>
    );
}

export default memo(AccountsPortfolio);
