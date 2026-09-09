import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link } from '@inertiajs/react';
import { Users, UserX, Trash2, ArrowUpRight, Activity } from 'lucide-react';
import { formatDisplayDate } from '@/lib/formatters';

interface Stats {
    totalUsers: number;
    suspendedUsers: number;
    trashedUsers: number;
    totalTransactions: number;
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
}

export default function Dashboard({ stats, recentUsers }: DashboardProps) {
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

                {/* 4-KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                TOTAL USERS
                            </span>
                            <Users className="h-4 w-4 text-slate-700" />
                        </div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold text-slate-900 tabular-nums">
                            {stats.totalUsers}
                        </p>
                        <span className="text-[10px] font-mono text-slate-500 block">Registered User Accounts</span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                SUSPENDED
                            </span>
                            <UserX className="h-4 w-4 text-amber-700" />
                        </div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold text-amber-800 tabular-nums">
                            {stats.suspendedUsers}
                        </p>
                        <span className="text-[10px] font-mono text-slate-500 block">Access Blocked Accounts</span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                SOFT-DELETED
                            </span>
                            <Trash2 className="h-4 w-4 text-rose-700" />
                        </div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold text-rose-800 tabular-nums">
                            {stats.trashedUsers}
                        </p>
                        <span className="text-[10px] font-mono text-slate-500 block">Pending Purge</span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-5 space-y-1">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                                SYSTEM TRANSACTIONS
                            </span>
                            <Activity className="h-4 w-4 text-emerald-700" />
                        </div>
                        <p className="font-mono text-2xl sm:text-3xl font-bold text-emerald-800 tabular-nums">
                            {stats.totalTransactions}
                        </p>
                        <span className="text-[10px] font-mono text-slate-500 block">Audited Ledger Entries</span>
                    </div>
                </div>

                {/* Recent Registrations Table */}
                <div className="border-2 border-slate-900 bg-white overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                        <div>
                            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">NEWEST ACCOUNTS</span>
                            <h3 className="font-serif text-lg font-bold text-slate-900">Recent Registrations</h3>
                        </div>
                        <Link
                            href={route('admin.users.index')}
                            className="px-3 py-1.5 bg-slate-900 text-white hover:bg-slate-800 text-xs font-mono font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                            <span>Manage All Users</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs font-sans">
                            <thead className="bg-background border-b border-slate-200 text-slate-500 font-mono text-[10px] font-bold uppercase tracking-widest">
                                <tr>
                                    <th className="px-6 py-3">User Details</th>
                                    <th className="px-6 py-3">Email Address</th>
                                    <th className="px-6 py-3">Access State</th>
                                    <th className="px-6 py-3">Joined Date</th>
                                    <th className="px-6 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                {recentUsers.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-8 text-center text-slate-500 font-mono">
                                            No recent user registrations.
                                        </td>
                                    </tr>
                                ) : (
                                    recentUsers.map((user) => (
                                        <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-8 w-8 bg-slate-100 text-slate-900 font-serif font-bold flex items-center justify-center text-xs border border-slate-300 shrink-0">
                                                        {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                                                    </div>
                                                    <span className="font-bold text-slate-900">{user.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-3 font-mono text-slate-600">{user.email}</td>
                                            <td className="px-6 py-3">
                                                {user.is_suspended ? (
                                                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border border-amber-300 text-amber-900 bg-amber-50">
                                                        Suspended
                                                    </span>
                                                ) : (
                                                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 border border-emerald-300 text-emerald-900 bg-emerald-50">
                                                        Active
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-3 font-mono text-slate-500">
                                                {formatDisplayDate(user.created_at)}
                                            </td>
                                            <td className="px-6 py-3 text-right">
                                                <Link
                                                    href={route('admin.users.show', user.id)}
                                                    className="px-2.5 py-1 text-[11px] font-mono font-bold uppercase border border-slate-300 text-slate-900 bg-white hover:bg-slate-900 hover:text-white transition-colors inline-block"
                                                >
                                                    View Details
                                                </Link>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
