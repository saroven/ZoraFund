import { Link } from '@inertiajs/react';
import { Banknote, CreditCard, Edit2, Eye, Layers, RotateCcw, Smartphone, Trash2, TrendingUp, Wallet } from 'lucide-react';
import { MotionScaleTap, MotionStaggerItem, MotionStaggerList } from '@/Components/Motion/MotionPrimitives';
import { useCurrency } from '@/hooks/useCurrency';

export interface VisualAccount {
    id: string;
    name: string;
    type: string;
    provider: string | null;
    balance: number;
    currency: string;
    is_active?: boolean;
    deleted_at?: string | null;
}

interface AccountCardGridProps<T extends VisualAccount> {
    accounts: T[];
    isTrashed?: boolean;
    onEdit: (acc: T) => void;
    onDelete: (acc: T) => void;
    onRestore: (acc: T) => void;
}

const TYPE_STYLES: Record<string, { label: string; iconBg: string; icon: typeof Wallet }> = {
    bank: {
        label: 'Bank Account',
        iconBg: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
        icon: Wallet,
    },
    wallet: {
        label: 'Digital Wallet',
        iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
        icon: Smartphone,
    },
    credit_card: {
        label: 'Credit Card',
        iconBg: 'bg-rose-50 text-rose-700 border-rose-200/70',
        icon: CreditCard,
    },
    cash: {
        label: 'Cash Reserve',
        iconBg: 'bg-amber-50 text-amber-700 border-amber-200/70',
        icon: Banknote,
    },
    investment: {
        label: 'Investment',
        iconBg: 'bg-violet-50 text-violet-700 border-violet-200/70',
        icon: TrendingUp,
    },
    other: {
        label: 'Other Account',
        iconBg: 'bg-slate-100 text-slate-700 border-slate-200/70',
        icon: Layers,
    },
};

/**
 * Visual wallet/bank card grid replacing dense tabular account rows.
 */
export default function AccountCardGrid<T extends VisualAccount>({
    accounts,
    isTrashed = false,
    onEdit,
    onDelete,
    onRestore,
}: AccountCardGridProps<T>) {
    const { format } = useCurrency();

    if (accounts.length === 0) {
        return (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 px-6 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-900">
                    {isTrashed ? 'No archived accounts' : 'No accounts found'}
                </p>
                <p className="text-xs text-slate-500">
                    {isTrashed ? 'Deleted accounts appear here for recovery.' : 'Add a bank, wallet, or cash account to get started.'}
                </p>
            </div>
        );
    }

    return (
        <MotionStaggerList className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((acc) => {
                const style = TYPE_STYLES[acc.type] ?? TYPE_STYLES.bank;
                const Icon = style.icon;

                return (
                    <MotionStaggerItem key={acc.id}>
                        <MotionScaleTap>
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-5 h-full">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${style.iconBg}`}>
                                            <Icon className="h-4 w-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-sm font-bold text-slate-900 truncate">{acc.name}</h3>
                                            <p className="text-xs text-slate-500 truncate">
                                                {acc.provider || style.label}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 shrink-0">
                                        {style.label}
                                    </span>
                                </div>

                                <div className="space-y-1">
                                    <span className="text-[11px] font-medium text-slate-400 block">Current Balance</span>
                                    <p className={`text-2xl font-bold tabular-nums ${Number(acc.balance) < 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                                        {format(acc.balance, acc.currency)}
                                    </p>
                                </div>

                                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                    {isTrashed ? (
                                        <button
                                            type="button"
                                            onClick={() => onRestore(acc)}
                                            className="w-full py-2 px-3 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                        >
                                            <RotateCcw className="h-3.5 w-3.5" />
                                            <span>Restore Account</span>
                                        </button>
                                    ) : (
                                        <>
                                            <Link
                                                href={route('accounts.show', acc.id)}
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 text-xs font-semibold transition-colors"
                                            >
                                                <Eye className="h-3.5 w-3.5" />
                                                <span>Details</span>
                                            </Link>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => onEdit(acc)}
                                                    className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                                    aria-label={`Edit ${acc.name}`}
                                                >
                                                    <Edit2 className="h-3.5 w-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onDelete(acc)}
                                                    className="p-2 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                                    aria-label={`Delete ${acc.name}`}
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            </div>
                        </MotionScaleTap>
                    </MotionStaggerItem>
                );
            })}
        </MotionStaggerList>
    );
}
