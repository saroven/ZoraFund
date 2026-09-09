import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, User, Mail, Shield, Calendar, CreditCard, Target, Activity } from 'lucide-react';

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
    return (
        <AdminLayout header={`User Details - ${user.name}`}>
            <Head title={`Admin - User ${user.name}`} />

            <div className="space-y-6">
                <Link
                    href={route('admin.users.index')}
                    className="inline-flex items-center gap-2 text-xs font-mono text-slate-400 hover:text-white"
                >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to User List</span>
                </Link>

                <div className="bg-slate-900 border border-slate-800 rounded-lg p-6 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 font-serif font-bold text-lg flex items-center justify-center">
                                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div>
                                <h2 className="font-mono text-lg font-bold text-white">{user.name}</h2>
                                <p className="font-mono text-xs text-slate-400">{user.email}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {user.deleted_at ? (
                                <span className="px-3 py-1 rounded text-xs font-mono bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                    Soft-Deleted
                                </span>
                            ) : user.is_suspended ? (
                                <span className="px-3 py-1 rounded text-xs font-mono bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                    Suspended
                                </span>
                            ) : (
                                <span className="px-3 py-1 rounded text-xs font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                    Active Account
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Meta Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
                        <div className="bg-slate-950 p-4 rounded border border-slate-800">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <Shield className="h-4 w-4 text-amber-400" />
                                <span>Assigned Roles</span>
                            </div>
                            <div className="mt-2 flex flex-wrap gap-1">
                                {user.roles.length === 0 ? (
                                    <span className="text-slate-500">Standard User</span>
                                ) : (
                                    user.roles.map((r) => (
                                        <span key={r.id} className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 uppercase font-bold text-[10px]">
                                            {r.name}
                                        </span>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="bg-slate-950 p-4 rounded border border-slate-800">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <Calendar className="h-4 w-4 text-slate-400" />
                                <span>Account Metadata</span>
                            </div>
                            <p className="text-slate-300 mt-1">Joined: {new Date(user.created_at).toLocaleString()}</p>
                            <p className="text-slate-500 text-[10px] mt-1">ID: {user.id}</p>
                        </div>

                        <div className="bg-slate-950 p-4 rounded border border-slate-800">
                            <div className="flex items-center gap-2 text-slate-400 mb-1">
                                <Activity className="h-4 w-4 text-emerald-400" />
                                <span>Platform Metrics</span>
                            </div>
                            <div className="space-y-1 mt-1 text-slate-300">
                                <p>Accounts: <strong className="text-white">{user.accounts_count}</strong></p>
                                <p>Transactions: <strong className="text-white">{user.transactions_count}</strong></p>
                                <p>Goals: <strong className="text-white">{user.goals_count}</strong></p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
