import AdminLayout from '@/Layouts/AdminLayout';
import { Head, Link, useForm, router } from '@inertiajs/react';
import { useState, FormEvent, useEffect, useRef } from 'react';
import { UserX, UserCheck, Trash2, AlertTriangle, X, Users, ShieldAlert } from 'lucide-react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import SecondaryButton from '@/Components/SecondaryButton';
import DangerButton from '@/Components/DangerButton';
import DataView, { Column } from '@/Components/DataView';
import { formatDisplayDate } from '@/lib/formatters';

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
        status?: string;
    };
    summary: {
        total: number;
        active: number;
        suspended: number;
        softDeleted: number;
    };
    userPermissions: string[];
}

export default function Index({ users, filters, summary, userPermissions }: UsersIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedStatus, setSelectedStatus] = useState<string>(filters.status || 'all');
    const [forceDeleteTarget, setForceDeleteTarget] = useState<UserItem | null>(null);
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (searchTimer.current) clearTimeout(searchTimer.current);
        };
    }, []);

    const canSuspend = userPermissions.includes('suspend-users');
    const canDelete = userPermissions.includes('delete-users');

    const { data, setData, delete: destroy, processing, errors, reset } = useForm({
        password: '',
        email: '',
    });

    const handleSearch = (query: string) => {
        setSearch(query);
        if (searchTimer.current) clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => {
            router.get(
                route('admin.users.index'),
                { search: query || undefined, status: selectedStatus !== 'all' ? selectedStatus : undefined },
                { preserveState: true, replace: true }
            );
        }, 400);
    };

    const handleStatusFilter = (statusKey: string) => {
        setSelectedStatus(statusKey);
        if (searchTimer.current) clearTimeout(searchTimer.current);
        router.get(
            route('admin.users.index'),
            { search: search || undefined, status: statusKey !== 'all' ? statusKey : undefined },
            { preserveState: true }
        );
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

    const summaryCounts = summary ?? { total: users.data.length, active: 0, suspended: 0, softDeleted: 0 };

    const statusTabs = [
        { key: 'all', label: `All Users (${summaryCounts.total})` },
        { key: 'active', label: `Active (${summaryCounts.active})` },
        { key: 'suspended', label: `Suspended (${summaryCounts.suspended})` },
        { key: 'trashed', label: `Soft-Deleted (${summaryCounts.softDeleted})` },
    ];

    // Filtering is server-side (status query param); render the page rows as-is.
    const filteredUsers = users.data;

    const columns: Column<UserItem>[] = [
        {
            key: 'user',
            header: 'User Details',
            render: (user) => (
                <div className="flex items-center gap-3">
                    <div className="h-8 w-8 bg-slate-100 text-slate-900 font-serif font-bold flex items-center justify-center text-xs border border-slate-300 shrink-0">
                        {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div>
                        <div className="font-bold text-slate-900">{user.name}</div>
                        <div className="font-mono text-slate-500 text-xs">{user.email}</div>
                    </div>
                </div>
            )
        },
        {
            key: 'roles',
            header: 'Assigned Roles',
            render: (user) => (
                <div className="flex flex-wrap gap-1 font-mono">
                    {user.roles.length === 0 ? (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border border-slate-300 text-slate-600 bg-slate-100">
                            User
                        </span>
                    ) : (
                        user.roles.map((r) => (
                            <span
                                key={r.id}
                                className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border border-slate-900 text-slate-900 bg-white"
                            >
                                {r.name}
                            </span>
                        ))
                    )}
                </div>
            )
        },
        {
            key: 'status',
            header: 'Access Status',
            render: (user) => (
                <div className="font-mono">
                    {user.deleted_at ? (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border border-rose-300 text-rose-800 bg-rose-50">
                            Soft-Deleted
                        </span>
                    ) : user.is_suspended ? (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border border-amber-300 text-amber-900 bg-amber-50">
                            Suspended
                        </span>
                    ) : (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border border-emerald-300 text-emerald-800 bg-emerald-50">
                            Active
                        </span>
                    )}
                </div>
            )
        },
        {
            key: 'created_at',
            header: 'Created Date',
            render: (user) => (
                <span className="font-mono text-slate-500 text-xs">
                    {formatDisplayDate(user.created_at)}
                </span>
            )
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (user) => (
                <div className="flex items-center justify-end gap-1.5 font-mono">
                    <Link
                        href={route('admin.users.show', user.id)}
                        className="px-2.5 py-1 text-[11px] font-bold uppercase border border-slate-300 text-slate-900 bg-white hover:bg-slate-900 hover:text-white transition-colors"
                    >
                        Details
                    </Link>

                    {canSuspend && !user.deleted_at && (
                        <button
                            type="button"
                            onClick={() => handleSuspendToggle(user)}
                            className={`px-2 py-1 text-[11px] font-bold uppercase border transition-colors inline-flex items-center gap-1 cursor-pointer ${
                                user.is_suspended
                                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-900 hover:text-white'
                                    : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-900 hover:text-white'
                            }`}
                            title={user.is_suspended ? 'Unsuspend User' : 'Suspend User'}
                        >
                            {user.is_suspended ? <UserCheck className="h-3 w-3" /> : <UserX className="h-3 w-3" />}
                        </button>
                    )}

                    {canDelete && !user.deleted_at && (
                        <button
                            type="button"
                            onClick={() => handleSoftDelete(user)}
                            className="px-2 py-1 text-[11px] font-bold uppercase border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-800 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                            title="Soft Delete User"
                        >
                            <Trash2 className="h-3 w-3" />
                        </button>
                    )}

                    {canDelete && user.deleted_at && (
                        <button
                            type="button"
                            onClick={() => {
                                setForceDeleteTarget(user);
                                reset();
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold uppercase border border-rose-700 bg-rose-700 text-white hover:bg-rose-900 transition-colors inline-flex items-center gap-1 cursor-pointer"
                            title="Permanently Purge User"
                        >
                            <AlertTriangle className="h-3 w-3" />
                            <span>Purge</span>
                        </button>
                    )}
                </div>
            )
        }
    ];

    const renderUserCard = (user: UserItem) => (
        <div className="border-2 border-slate-900 bg-white p-5 space-y-4 flex flex-col justify-between h-full font-sans">
            <div className="space-y-3">
                <div className="flex items-start justify-between border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-slate-100 text-slate-900 font-serif font-bold flex items-center justify-center text-sm border border-slate-300 shrink-0">
                            {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div>
                            <h4 className="font-bold text-slate-900 text-sm">{user.name}</h4>
                            <p className="font-mono text-xs text-slate-500">{user.email}</p>
                        </div>
                    </div>

                    <div className="font-mono">
                        {user.deleted_at ? (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border border-rose-300 text-rose-800 bg-rose-50">
                                Deleted
                            </span>
                        ) : user.is_suspended ? (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border border-amber-300 text-amber-900 bg-amber-50">
                                Suspended
                            </span>
                        ) : (
                            <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 border border-emerald-300 text-emerald-800 bg-emerald-50">
                                Active
                            </span>
                        )}
                    </div>
                </div>

                <div className="font-mono text-xs space-y-1">
                    <div className="flex items-center justify-between text-slate-500">
                        <span>Joined:</span>
                        <span className="text-slate-900">{formatDisplayDate(user.created_at)}</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-500">
                        <span>Roles:</span>
                        <span className="text-slate-900">
                            {user.roles.length === 0 ? 'User' : user.roles.map((r) => r.name).join(', ')}
                        </span>
                    </div>
                </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2 font-mono">
                <Link
                    href={route('admin.users.show', user.id)}
                    className="px-3 py-1 text-xs font-bold uppercase border border-slate-300 text-slate-900 hover:bg-slate-900 hover:text-white transition-colors"
                >
                    Details
                </Link>

                {canSuspend && !user.deleted_at && (
                    <button
                        type="button"
                        onClick={() => handleSuspendToggle(user)}
                        className={`px-3 py-1 text-xs font-bold uppercase border transition-colors cursor-pointer ${
                            user.is_suspended
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-900 hover:text-white'
                                : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-900 hover:text-white'
                        }`}
                    >
                        {user.is_suspended ? 'Unsuspend' : 'Suspend'}
                    </button>
                )}

                {canDelete && !user.deleted_at && (
                    <button
                        type="button"
                        onClick={() => handleSoftDelete(user)}
                        className="px-3 py-1 text-xs font-bold uppercase border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-800 hover:text-white transition-colors cursor-pointer"
                    >
                        Delete
                    </button>
                )}

                {canDelete && user.deleted_at && (
                    <button
                        type="button"
                        onClick={() => {
                            setForceDeleteTarget(user);
                            reset();
                        }}
                        className="px-3 py-1 text-xs font-bold uppercase border border-rose-700 bg-rose-700 text-white hover:bg-rose-900 transition-colors cursor-pointer"
                    >
                        Purge
                    </button>
                )}
            </div>
        </div>
    );

    return (
        <AdminLayout header="User Directory">
            <Head title="Admin - User Management" />

            <div className="space-y-6">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">USER REGISTRY & GOVERNANCE</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">User Directory</h2>
                    </div>
                </div>

                {/* 4-KPI Grid matching Accounts/Transactions summary bar */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            TOTAL REGISTERED
                        </span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {summaryCounts.total}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Total Loaded Accounts
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            ACTIVE ACCOUNTS
                        </span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-emerald-800 tabular-nums truncate">
                            {summaryCounts.active}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Unrestricted Users
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            SUSPENDED ACCOUNTS
                        </span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-amber-800 tabular-nums truncate">
                            {summaryCounts.suspended}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Access Blocked
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            SOFT-DELETED RECORDS
                        </span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-rose-800 tabular-nums truncate">
                            {summaryCounts.softDeleted}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Pending Permanent Purge
                        </span>
                    </div>
                </div>

                {/* Status Filter Tabs Bar matching Accounts/Transactions */}
                <div className="border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs scrollbar-none flex-nowrap">
                        {statusTabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => handleStatusFilter(tab.key)}
                                aria-pressed={selectedStatus === tab.key}
                                className={`px-3 py-1.5 font-bold uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    selectedStatus === tab.key
                                        ? 'border-slate-900 bg-slate-900 text-white'
                                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* DataView Component */}
                <DataView<UserItem>
                    data={filteredUsers}
                    columns={columns}
                    cardRenderer={renderUserCard}
                    keyExtractor={(u) => u.id}
                    title="User Account Records"
                    subtitle="USER DIRECTORY"
                    searchable={true}
                    searchValue={search}
                    onSearchChange={handleSearch}
                    searchPlaceholder="Search by name or email..."
                    emptyMessage="No user accounts matched your search criteria."
                    pagination={{
                        current_page: users.current_page,
                        last_page: users.last_page,
                        links: users.links,
                    }}
                    defaultView="list"
                />
            </div>

            {/* Permanent Delete Modal */}
            <Modal show={!!forceDeleteTarget} onClose={() => setForceDeleteTarget(null)} maxWidth="md">
                {forceDeleteTarget && (
                    <form onSubmit={handleForceDeleteSubmit} className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-rose-600 block">IRREVERSIBLE ACTION</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">
                                    Permanent Delete Warning
                                </h2>
                            </div>
                            <button type="button" onClick={() => setForceDeleteTarget(null)} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <p className="text-xs text-slate-700 font-sans leading-relaxed">
                            You are about to permanently delete <strong className="text-slate-900">{forceDeleteTarget.name}</strong> ({forceDeleteTarget.email}).
                            This will permanently remove all associated accounts, transactions, and user records.
                        </p>

                        <div className="space-y-2 font-mono text-xs">
                            <InputLabel htmlFor="email" value="Type Target User Email to Confirm" />
                            <TextInput
                                id="email"
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                required
                                className="w-full font-mono text-xs mt-1"
                                placeholder={forceDeleteTarget.email}
                            />
                            <InputError message={errors.email} className="mt-1" />
                        </div>

                        <div className="space-y-2 font-mono text-xs">
                            <InputLabel htmlFor="password" value="Re-enter Admin Password to Confirm" />
                            <TextInput
                                id="password"
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                required
                                className="w-full font-mono text-xs mt-1"
                                placeholder="Enter your admin password"
                            />
                            <InputError message={errors.password} className="mt-1" />
                        </div>

                        <div className="flex justify-end gap-3 pt-2 font-mono">
                            <SecondaryButton type="button" onClick={() => setForceDeleteTarget(null)}>
                                Cancel
                            </SecondaryButton>
                            <DangerButton type="submit" disabled={processing}>
                                {processing ? 'Purging...' : 'Confirm Purge'}
                            </DangerButton>
                        </div>
                    </form>
                )}
            </Modal>
        </AdminLayout>
    );
}
