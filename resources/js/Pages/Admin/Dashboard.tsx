import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link } from '@inertiajs/react';
import {
    Users,
    UserX,
    Trash2,
    ArrowUpRight,
    Activity,
    DollarSign,
    CreditCard,
    AlertTriangle,
    Server,
    FileText,
    Sliders,
} from 'lucide-react';
import { WidgetShell, WidgetRow, WidgetEmpty } from '@/Components/Dashboard/WidgetParts';
import { formatDisplayDate } from '@/lib/formatters';

interface Stats {
    totalUsers: number;
    suspendedUsers: number;
    trashedUsers: number;
    totalTransactions: number;
}

interface Ops {
    mrr: number;
    activeSubscribers: number;
    churnRate: number;
    pendingJobs: number;
    failedJobs: number;
    systemStatus: string;
}

interface RecentUser {
    id: string;
    name: string;
    email: string;
    created_at: string;
    is_suspended: boolean;
}

interface DashboardProps {
    stats: Stats;
    recentUsers: RecentUser[];
    ops?: Ops;
}

const COMPOSITION = [
    { key: 'active', label: 'Active', color: '#047857' },
    { key: 'suspended', label: 'Suspended', color: '#b45309' },
    { key: 'trashed', label: 'Soft-Deleted', color: '#be123c' },
];

export default function Dashboard({ stats, recentUsers, ops }: DashboardProps) {
    const activeUsers = Math.max(0, stats.totalUsers - stats.suspendedUsers - stats.trashedUsers);
    const composition = [
        { ...COMPOSITION[0], count: activeUsers },
        { ...COMPOSITION[1], count: stats.suspendedUsers },
        { ...COMPOSITION[2], count: stats.trashedUsers },
    ];
    const hasComposition = stats.totalUsers > 0;

    return (
        <AdminLayout header="Admin Control Panel">
            <Head title="SaaS Admin Dashboard" />

            <div className="space-y-8">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">SAAS CONTROL CENTER</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">System Overview</h2>
                    </div>
                </div>

                {/* LEVEL 1: Platform Pulse Hero */}
                <section className="border-2 border-slate-900 bg-white p-5 sm:p-8 lg:p-10 min-w-0">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start min-w-0">
                        {/* Left: Master Metric */}
                        <div className="lg:col-span-7 space-y-3 sm:space-y-4 min-w-0">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                TOTAL REGISTERED ACCOUNTS
                            </span>
                            <div className="text-3xl sm:text-5xl lg:text-6xl font-mono font-bold tracking-tight text-slate-900 tabular-nums">
                                {stats.totalUsers.toLocaleString('en-US')}
                            </div>
                            <p className="text-xs text-slate-500 font-sans">
                                <strong className="text-slate-900">{activeUsers.toLocaleString('en-US')} active</strong> ·{' '}
                                {stats.suspendedUsers.toLocaleString('en-US')} suspended ·{' '}
                                {stats.trashedUsers.toLocaleString('en-US')} pending purge
                            </p>

                            {/* Account Composition Bar */}
                            {hasComposition && (
                                <div className="pt-4 space-y-3">
                                    <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                        ACCOUNT COMPOSITION
                                    </span>
                                    <div className="flex h-2 w-full border border-slate-200" role="img" aria-label="Account composition breakdown">
                                        {composition.map((item) => {
                                            const pct = (item.count / stats.totalUsers) * 100;
                                            return (
                                                <div
                                                    key={item.key}
                                                    className="h-full transition-all duration-500"
                                                    style={{ width: `${Math.min(100, pct)}%`, backgroundColor: item.color }}
                                                    title={`${item.label}: ${pct.toFixed(1)}%`}
                                                />
                                            );
                                        })}
                                    </div>
                                    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                                        {composition.map((item) => {
                                            const pct = (item.count / stats.totalUsers) * 100;
                                            return (
                                                <div key={item.key} className="flex items-center gap-1.5">
                                                    <span className="h-2 w-2 shrink-0 border border-slate-900/20" style={{ backgroundColor: item.color }} />
                                                    <span className="text-[10px] font-mono font-bold text-slate-700">{item.label}</span>
                                                    <span className="text-[10px] font-mono text-slate-500 tabular-nums">{item.count.toLocaleString('en-US')}</span>
                                                    <span className="text-[10px] font-mono text-slate-400 tabular-nums">{pct.toFixed(0)}%</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Ledger Throughput Strip */}
                            <div className="pt-3 space-y-2">
                                <div className="flex justify-between text-xs font-mono text-slate-500 border-t border-slate-100 pt-1.5">
                                    <span>LEDGER THROUGHPUT</span>
                                    <span className="text-slate-900 font-bold tabular-nums">
                                        {stats.totalTransactions.toLocaleString('en-US')} audited entries
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Right: Revenue & Ops Breakdown */}
                        <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l-2 border-slate-200 pt-6 lg:pt-0 lg:pl-10 space-y-6">
                            <div className="space-y-1">
                                <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                    MONTHLY RECURRING (MRR)
                                </span>
                                <div className="text-2xl font-mono font-bold text-emerald-800 tabular-nums">
                                    ${Number(ops?.mrr ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                                </div>
                            </div>

                            <div className="space-y-1 border-t border-slate-100 pt-4">
                                <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                    ACTIVE SUBSCRIBERS
                                </span>
                                <div className="text-2xl font-mono font-bold text-slate-700 tabular-nums">
                                    {(ops?.activeSubscribers ?? 0).toLocaleString('en-US')}
                                </div>
                            </div>

                            <div className="space-y-1 border-t border-slate-100 pt-4">
                                <span className="text-xs font-mono font-semibold text-slate-500 uppercase tracking-wider block">
                                    SYSTEM STATUS
                                </span>
                                <div className="text-xl font-mono font-bold text-slate-900 tabular-nums uppercase">
                                    {ops?.systemStatus ?? 'operational'}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Quick Navigation Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <Link
                        href={route('admin.users.index')}
                        className="p-4 border border-slate-300 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-900 transition-colors flex items-center gap-3 cursor-pointer"
                    >
                        <Users className="h-4 w-4 text-slate-700 shrink-0" />
                        <div className="text-left">
                            <span className="text-xs font-mono font-bold uppercase tracking-wider block">Manage Users</span>
                            <span className="text-[10px] text-slate-500">Directory & roles</span>
                        </div>
                    </Link>

                    <Link
                        href={route('admin.subscriptions.index')}
                        className="p-4 border border-slate-300 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-900 transition-colors flex items-center gap-3 cursor-pointer"
                    >
                        <CreditCard className="h-4 w-4 text-emerald-800 shrink-0" />
                        <div className="text-left">
                            <span className="text-xs font-mono font-bold uppercase tracking-wider block">Subscriptions</span>
                            <span className="text-[10px] text-slate-500">Plans & revenue</span>
                        </div>
                    </Link>

                    <Link
                        href={route('admin.logs.index')}
                        className="p-4 border border-slate-300 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-900 transition-colors flex items-center gap-3 cursor-pointer"
                    >
                        <FileText className="h-4 w-4 text-slate-700 shrink-0" />
                        <div className="text-left">
                            <span className="text-xs font-mono font-bold uppercase tracking-wider block">Audit Logs</span>
                            <span className="text-[10px] text-slate-500">Activity trail</span>
                        </div>
                    </Link>

                    <Link
                        href={route('admin.settings.index')}
                        className="p-4 border border-slate-300 hover:border-slate-900 bg-white hover:bg-slate-50 text-slate-900 transition-colors flex items-center gap-3 cursor-pointer"
                    >
                        <Sliders className="h-4 w-4 text-slate-700 shrink-0" />
                        <div className="text-left">
                            <span className="text-xs font-mono font-bold uppercase tracking-wider block">Settings</span>
                            <span className="text-[10px] text-slate-500">Platform config</span>
                        </div>
                    </Link>
                </div>

                {/* LEVEL 2: Grid — Registrations Ledger & Ops Health */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-7 flex flex-col">
                        <WidgetShell
                            eyebrow="NEWEST ACCOUNTS"
                            title="Recent Registrations"
                            actionHref={route('admin.users.index')}
                            actionLabel="Manage All Users"
                        >
                            {recentUsers.length === 0 ? (
                                <WidgetEmpty
                                    message="No recent user registrations."
                                    actionLabel="Open Directory"
                                    actionHref={route('admin.users.index')}
                                />
                            ) : (
                                <div className="space-y-3">
                                    {recentUsers.map((user) => (
                                        <WidgetRow
                                            key={user.id}
                                            icon={user.is_suspended ? UserX : Users}
                                            iconTone={user.is_suspended ? 'text-amber-700' : 'text-slate-700'}
                                            label={user.name}
                                            meta={user.email}
                                            value={formatDisplayDate(user.created_at)}
                                            badge={
                                                user.is_suspended ? (
                                                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border border-amber-300 text-amber-900 bg-amber-50">
                                                        Suspended
                                                    </span>
                                                ) : (
                                                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border border-emerald-300 text-emerald-900 bg-emerald-50">
                                                        Active
                                                    </span>
                                                )
                                            }
                                        />
                                    ))}
                                    <Link
                                        href={route('admin.users.index')}
                                        className="w-full py-2.5 px-3 border border-slate-900 hover:bg-slate-900 hover:text-white text-slate-900 text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                        <span>Manage All Users</span>
                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                    </Link>
                                </div>
                            )}
                        </WidgetShell>
                    </div>

                    <div className="lg:col-span-5 flex flex-col gap-8">
                        <WidgetShell
                            eyebrow="REVENUE PULSE"
                            title="Subscription Health"
                            actionHref={route('admin.subscriptions.index')}
                            actionLabel="Revenue Ops"
                        >
                            <div className="space-y-3">
                                <WidgetRow
                                    icon={DollarSign}
                                    iconTone="text-emerald-700"
                                    label="Monthly Recurring Revenue"
                                    meta={`Churn ${ops?.churnRate ?? 0}% trailing 30d`}
                                    value={`$${Number(ops?.mrr ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                                    valueTone="text-emerald-800"
                                />
                                <WidgetRow
                                    icon={CreditCard}
                                    label="Active Subscribers"
                                    meta="Paying accounts"
                                    value={(ops?.activeSubscribers ?? 0).toLocaleString('en-US')}
                                />
                                <WidgetRow
                                    icon={Activity}
                                    label="Ledger Entries"
                                    meta="System-wide audited rows"
                                    value={stats.totalTransactions.toLocaleString('en-US')}
                                />
                            </div>
                        </WidgetShell>

                        <WidgetShell
                            eyebrow="INFRASTRUCTURE"
                            title="Operations Watch"
                            actionHref={route('admin.health.index')}
                            actionLabel="Telemetry"
                        >
                            <div className="space-y-3">
                                <WidgetRow
                                    icon={AlertTriangle}
                                    iconTone={(ops?.failedJobs ?? 0) > 0 ? 'text-rose-700' : 'text-slate-700'}
                                    label="Failed Queue Jobs"
                                    meta={`Pending: ${(ops?.pendingJobs ?? 0).toLocaleString('en-US')}`}
                                    value={(ops?.failedJobs ?? 0).toLocaleString('en-US')}
                                    valueTone={(ops?.failedJobs ?? 0) > 0 ? 'text-rose-800' : 'text-slate-900'}
                                />
                                <WidgetRow
                                    icon={Server}
                                    label="Platform Mode"
                                    meta="Operating status"
                                    value={(ops?.systemStatus ?? 'operational').toUpperCase()}
                                />
                                <WidgetRow
                                    icon={Trash2}
                                    iconTone="text-rose-700"
                                    label="Records Pending Purge"
                                    meta="Soft-deleted accounts"
                                    value={stats.trashedUsers.toLocaleString('en-US')}
                                    valueTone="text-rose-800"
                                />
                            </div>
                        </WidgetShell>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
