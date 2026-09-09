import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link } from '@inertiajs/react';
import { Users, UserX, Trash2, ArrowUpRight, Activity } from 'lucide-react';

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
                {/* Stat Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-mono text-slate-400">Total Users</span>
                            <Users className="h-4 w-4 text-amber-400" />
                        </div>
                        <p className="mt-3 text-2xl font-mono font-bold text-white">{stats.totalUsers}</p>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-mono text-slate-400">Suspended Users</span>
                            <UserX className="h-4 w-4 text-rose-400" />
                        </div>
                        <p className="mt-3 text-2xl font-mono font-bold text-rose-400">{stats.suspendedUsers}</p>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-mono text-slate-400">Soft-Deleted</span>
                            <Trash2 className="h-4 w-4 text-slate-500" />
                        </div>
                        <p className="mt-3 text-2xl font-mono font-bold text-slate-300">{stats.trashedUsers}</p>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-mono text-slate-400">Total Transactions</span>
                            <Activity className="h-4 w-4 text-emerald-400" />
                        </div>
                        <p className="mt-3 text-2xl font-mono font-bold text-emerald-400">{stats.totalTransactions}</p>
                    </div>
                </div>

                {/* Recent Users Table */}
                <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                    <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                        <h3 className="font-mono text-sm font-bold text-white">Recent Registrations</h3>
                        <Link
                            href={route('admin.users.index')}
                            className="text-xs font-mono text-amber-400 hover:underline flex items-center gap-1"
                        >
                            <span>Manage All Users</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs font-mono">
                            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider">
                                <tr>
                                    <th className="px-6 py-3">Name</th>
                                    <th className="px-6 py-3">Email</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3">Joined</th>
                                    <th className="px-6 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800">
                                {recentUsers.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                                            No recent users found.
                                        </td>
                                    </tr>
                                ) : (
                                    recentUsers.map((user) => (
                                        <tr key={user.id} className="hover:bg-slate-800/50">
                                            <td className="px-6 py-3 text-slate-200 font-bold">{user.name}</td>
                                            <td className="px-6 py-3 text-slate-400">{user.email}</td>
                                            <td className="px-6 py-3">
                                                {user.is_suspended ? (
                                                    <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                                        Suspended
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                        Active
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-6 py-3 text-slate-400">
                                                {new Date(user.created_at).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-3 text-right">
                                                <Link
                                                    href={route('admin.users.show', user.id)}
                                                    className="text-amber-400 hover:underline"
                                                >
                                                    View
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
