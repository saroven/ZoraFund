import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Shield, Calendar, Activity, CreditCard, Target, ArrowLeftRight } from 'lucide-react';
import { WidgetShell, WidgetRow } from '@/Components/Dashboard/WidgetParts';
import { StatusBadge } from '@/Components/Admin/AdminWidgets';
import { formatDisplayDate } from '@/lib/formatters';

interface UserDetailProps {
    user: {
        id: string;
        name: string;
        email: string;
        is_suspended: boolean;
        deleted_at: string | null;
        created_at: string;
        updated_at: string;
        roles: { id: number; name: string }[];
        accounts_count: number;
        transactions_count: number;
        goals_count: number;
    };
}

export default function Show({ user }: UserDetailProps) {
    const status = user.deleted_at ? (
        <StatusBadge tone="deleted">Soft-Deleted Account</StatusBadge>
    ) : user.is_suspended ? (
        <StatusBadge tone="suspended">Suspended Account</StatusBadge>
    ) : (
        <StatusBadge tone="active">Active Account</StatusBadge>
    );

    return (
        <AdminLayout header={`User Profile - ${user.name}`}>
            <Head title={`Admin - User ${user.name}`} />

            <div className="space-y-6">
                <Link
                    href={route('admin.users.index')}
                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-mono text-xs font-bold uppercase transition-colors"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to Directory</span>
                </Link>

                <WidgetShell eyebrow="USER GOVERNANCE PROFILE" title={user.name} actionNode={status}>
                    <div className="space-y-3">
                        <WidgetRow
                            icon={Shield}
                            label={user.email}
                            meta={`UUID: ${user.id}`}
                            value={user.roles.length === 0 ? 'Standard User' : user.roles.map((r) => r.name).join(', ')}
                        />
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-100">
                            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                                <div>
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">ACCESS CONTROL</span>
                                    <h4 className="font-serif text-base font-bold text-slate-900">Security Roles</h4>
                                </div>
                                <div className="flex flex-wrap gap-1.5">
                                    {user.roles.length === 0 ? (
                                        <StatusBadge>Standard User</StatusBadge>
                                    ) : (
                                        user.roles.map((r) => (
                                            <StatusBadge key={r.id} tone="neutral">
                                                {r.name}
                                            </StatusBadge>
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                                <div>
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">AUDIT TRAIL</span>
                                    <h4 className="font-serif text-base font-bold text-slate-900">Metadata</h4>
                                </div>
                                <div className="space-y-3">
                                    <WidgetRow
                                        icon={Calendar}
                                        label="Joined"
                                        value={formatDisplayDate(user.created_at)}
                                    />
                                    <WidgetRow
                                        icon={Activity}
                                        label="Last Updated"
                                        value={formatDisplayDate(user.updated_at)}
                                    />
                                </div>
                            </div>

                            <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                                <div>
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">LEDGER FOOTPRINT</span>
                                    <h4 className="font-serif text-base font-bold text-slate-900">Activity Summary</h4>
                                </div>
                                <div className="space-y-3">
                                    <WidgetRow
                                        icon={CreditCard}
                                        label="Accounts"
                                        value={String(user.accounts_count)}
                                    />
                                    <WidgetRow
                                        icon={ArrowLeftRight}
                                        label="Transactions"
                                        value={String(user.transactions_count)}
                                    />
                                    <WidgetRow
                                        icon={Target}
                                        label="Goals"
                                        value={String(user.goals_count)}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </WidgetShell>
            </div>
        </AdminLayout>
    );
}
