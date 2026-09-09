import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link, useForm, router } from '@inertiajs/react';
import { useState, FormEvent } from 'react';
import { Search, UserX, UserCheck, Trash2, AlertTriangle, Key } from 'lucide-react';

interface Role {
    id: number;
    name: string;
}

interface UserItem {
    id: string;
    name: string;
    email: string;
    is_suspended: boolean;
    deleted_at: string | null;
    created_at: string;
    roles: Role[];
}

interface UsersIndexProps {
    users: {
        data: UserItem[];
        links: any[];
        current_page: number;
        last_page: number;
    };
    filters: {
        search?: string;
    };
    userPermissions: string[];
}

export default function Index({ users, filters, userPermissions }: UsersIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [forceDeleteTarget, setForceDeleteTarget] = useState<UserItem | null>(null);

    const canSuspend = userPermissions.includes('suspend-users');
    const canDelete = userPermissions.includes('delete-users');

    const { data, setData, post, delete: destroy, processing, errors, reset } = useForm({
        password: '',
    });

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get(route('admin.users.index'), { search }, { preserveState: true });
    };

    const handleSuspendToggle = (user: UserItem) => {
        if (!confirm(`Are you sure you want to ${user.is_suspended ? 'unsuspend' : 'suspend'} ${user.name}?`)) {
            return;
        }
        router.patch(route('admin.users.suspend', user.id));
    };

    const handleSoftDelete = (user: UserItem) => {
        if (!confirm(`Are you sure you want to soft-delete ${user.name}?`)) {
            return;
        }
        router.delete(route('admin.users.destroy', user.id));
    };

    const handleForceDeleteSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!forceDeleteTarget) return;

        destroy(route('admin.users.force-destroy', forceDeleteTarget.id), {
            onSuccess: () => {
                setForceDeleteTarget(null);
                reset();
            },
        });
    };

    return (
        <AdminLayout header="User Management">
            <Head title="Admin - User Management" />

            <div className="space-y-6">
                {/* Search Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900 border border-slate-800 p-4 rounded-lg">
                    <form onSubmit={handleSearch} className="relative w-full sm:w-80">
                        <input
                            type="text"
                            placeholder="Search users by name or email..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 pl-9 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
                        />
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    </form>

                    <div className="text-xs font-mono text-slate-400">
                        Showing {users.data.length} users (Page {users.current_page} of {users.last_page})
                    </div>
                </div>

                {/* Users Table */}
                <div className="bg-slate-900 border border-slate-800 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs font-mono">
                            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider">
                                <tr>
                                    <th className="px-6 py-3">User</th>
                                    <th className="px-6 py-3">Roles</th>
                                    <th className="px-6 py-3">Status</th>
                                    <th className="px-6 py-3">Created</th>
                                    <th className="px-6 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800">
                                {users.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                                            No users matched your query.
                                        </td>
                                    </tr>
                                ) : (
                                    users.data.map((user) => (
                                        <tr key={user.id} className={`hover:bg-slate-800/50 ${user.deleted_at ? 'bg-slate-950/60 opacity-75' : ''}`}>
                                            <td className="px-6 py-4">
                                                <div className="font-bold text-white">{user.name}</div>
                                                <div className="text-slate-400">{user.email}</div>
                                                <div className="text-[10px] text-slate-600 font-mono">ID: {user.id}</div>
                                            </td>

                                            <td className="px-6 py-4">
                                                <div className="flex flex-wrap gap-1">
                                                    {user.roles.length === 0 ? (
                                                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400">User</span>
                                                    ) : (
                                                        user.roles.map((r) => (
                                                            <span
                                                                key={r.id}
                                                                className="px-2 py-0.5 rounded text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 font-bold uppercase"
                                                            >
                                                                {r.name}
                                                            </span>
                                                        ))
                                                    )}
                                                </div>
                                            </td>

                                            <td className="px-6 py-4">
                                                {user.deleted_at ? (
                                                    <span className="px-2 py-0.5 rounded text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 font-bold">
                                                        Soft-Deleted
                                                    </span>
                                                ) : user.is_suspended ? (
                                                    <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20">
                                                        Suspended
                                                    </span>
                                                ) : (
                                                    <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                                        Active
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-6 py-4 text-slate-400">
                                                {new Date(user.created_at).toLocaleDateString()}
                                            </td>

                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Link
                                                        href={route('admin.users.show', user.id)}
                                                        className="px-2 py-1 rounded bg-slate-800 text-slate-200 hover:bg-slate-700 text-[11px]"
                                                    >
                                                        Details
                                                    </Link>

                                                    {/* Conditionally rendered based on suspend-users permission */}
                                                    {canSuspend && !user.deleted_at && (
                                                        <button
                                                            onClick={() => handleSuspendToggle(user)}
                                                            className={`px-2 py-1 rounded text-[11px] flex items-center gap-1 ${
                                                                user.is_suspended
                                                                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                                                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20 hover:bg-amber-500/20'
                                                            }`}
                                                        >
                                                            {user.is_suspended ? <UserCheck className="h-3 w-3" /> : <UserX className="h-3 w-3" />}
                                                            <span>{user.is_suspended ? 'Unsuspend' : 'Suspend'}</span>
                                                        </button>
                                                    )}

                                                    {/* Conditionally rendered based on delete-users permission */}
                                                    {canDelete && !user.deleted_at && (
                                                        <button
                                                            onClick={() => handleSoftDelete(user)}
                                                            className="px-2 py-1 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 hover:bg-rose-500/20 text-[11px] flex items-center gap-1"
                                                        >
                                                            <Trash2 className="h-3 w-3" />
                                                            <span>Delete</span>
                                                        </button>
                                                    )}

                                                    {/* Permanent Force Delete Button - Only shown if user is soft-deleted and admin has delete-users permission */}
                                                    {canDelete && user.deleted_at && (
                                                        <button
                                                            onClick={() => {
                                                                setForceDeleteTarget(user);
                                                                reset();
                                                            }}
                                                            className="px-2 py-1 rounded bg-red-600 text-white hover:bg-red-700 font-bold text-[11px] flex items-center gap-1"
                                                        >
                                                            <AlertTriangle className="h-3 w-3" />
                                                            <span>Permanent Delete</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Permanent Delete Confirmation Modal */}
            {forceDeleteTarget && (
                <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-slate-900 border border-rose-500/50 rounded-lg p-6 max-w-md w-full space-y-4">
                        <div className="flex items-center gap-3 text-rose-400">
                            <AlertTriangle className="h-6 w-6 shrink-0" />
                            <h3 className="font-mono text-base font-bold">Permanent Deletion Warning</h3>
                        </div>

                        <p className="text-xs text-slate-300">
                            You are about to permanently purge <strong className="text-white">{forceDeleteTarget.name}</strong> ({forceDeleteTarget.email}).
                            This action is <strong>irreversible</strong> and will permanently purge all linked records.
                        </p>

                        <form onSubmit={handleForceDeleteSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-mono text-slate-400 mb-1">
                                    Re-enter your admin password to confirm:
                                </label>
                                <div className="relative">
                                    <input
                                        type="password"
                                        value={data.password}
                                        onChange={(e) => setData('password', e.target.value)}
                                        required
                                        className="w-full bg-slate-950 border border-slate-800 rounded px-3 py-2 pl-9 text-xs font-mono text-white focus:outline-none focus:border-rose-500"
                                        placeholder="Admin password"
                                    />
                                    <Key className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                                </div>
                                {errors.password && (
                                    <p className="mt-1 text-[11px] font-mono text-rose-400">{errors.password}</p>
                                )}
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setForceDeleteTarget(null)}
                                    className="px-4 py-2 rounded bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-mono"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="px-4 py-2 rounded bg-rose-600 text-white hover:bg-rose-700 text-xs font-mono font-bold disabled:opacity-50"
                                >
                                    {processing ? 'Purging...' : 'Confirm Permanent Delete'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
