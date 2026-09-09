import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, Shield, Calendar, Activity, CreditCard, Target, ArrowLeftRight } from 'lucide-react';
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

                {/* Primary Overview Container */}
                <div className="border-2 border-slate-900 bg-white p-6 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
                        <div className="flex items-center gap-4">
                            <div className="h-14 w-14 bg-slate-100 text-slate-900 font-serif font-bold text-2xl flex items-center justify-center border-2 border-slate-900 shrink-0">
                                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                            </div>
                            <div>
                                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">USER GOVERNANCE PROFILE</span>
                                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">{user.name}</h2>
                                <p className="font-mono text-xs text-slate-600 mt-0.5">{user.email}</p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {user.deleted_at ? (
                                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1 border border-rose-300 text-rose-800 bg-rose-50">
                                    Soft-Deleted Account
                                </span>
                            ) : user.is_suspended ? (
                                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1 border border-amber-300 text-amber-900 bg-amber-50">
                                    Suspended Account
                                </span>
                            ) : (
                                <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1 border border-emerald-300 text-emerald-800 bg-emerald-50">
                                    Active Account
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Metadata & Metric Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 font-mono text-xs">
                        <div className="border border-slate-200 bg-slate-50 p-5 space-y-3">
                            <div className="flex items-center gap-2 text-slate-900 font-bold uppercase tracking-wider border-b border-slate-200 pb-2">
                                <Shield className="h-4 w-4 text-slate-700" />
                                <span>Security Roles</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {user.roles.length === 0 ? (
                                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border border-slate-300 text-slate-600 bg-white">
                                        Standard User
                                    </span>
                                ) : (
                                    user.roles.map((r) => (
                                        <span key={r.id} className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border border-slate-900 text-slate-900 bg-white">
                                            {r.name}
                                        </span>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="border border-slate-200 bg-slate-50 p-5 space-y-3">
                            <div className="flex items-center gap-2 text-slate-900 font-bold uppercase tracking-wider border-b border-slate-200 pb-2">
                                <Calendar className="h-4 w-4 text-slate-700" />
                                <span>Audit Metadata</span>
                            </div>
                            <div className="space-y-1 text-slate-700 pt-1">
                                <p><span className="text-slate-500">Joined:</span> {formatDisplayDate(user.created_at)}</p>
                                <p className="text-[10px] text-slate-500 truncate mt-1">UUID: {user.id}</p>
                            </div>
                        </div>

                        <div className="border border-slate-200 bg-slate-50 p-5 space-y-3">
                            <div className="flex items-center gap-2 text-slate-900 font-bold uppercase tracking-wider border-b border-slate-200 pb-2">
                                <Activity className="h-4 w-4 text-slate-700" />
                                <span>Activity Summary</span>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center pt-1">
                                <div className="bg-white border border-slate-200 p-2">
                                    <span className="text-[9px] text-slate-500 uppercase block">ACCOUNTS</span>
                                    <span className="font-bold text-slate-900 text-base">{user.accounts_count}</span>
                                </div>
                                <div className="bg-white border border-slate-200 p-2">
                                    <span className="text-[9px] text-slate-500 uppercase block">TXS</span>
                                    <span className="font-bold text-slate-900 text-base">{user.transactions_count}</span>
                                </div>
                                <div className="bg-white border border-slate-200 p-2">
                                    <span className="text-[9px] text-slate-500 uppercase block">GOALS</span>
                                    <span className="font-bold text-slate-900 text-base">{user.goals_count}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
