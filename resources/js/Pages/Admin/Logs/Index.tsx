import AdminLayout from '@/Layouts/AdminLayout';
import { Head, router } from '@inertiajs/react';
import { useState, useEffect, useRef, FormEvent } from 'react';
import { ShieldAlert, FileText, Code, Eye, X, Activity, User, Calendar, Terminal } from 'lucide-react';
import Modal from '@/Components/Modal';
import DataView, { Column } from '@/Components/DataView';
import { WidgetShell, WidgetRow } from '@/Components/Dashboard/WidgetParts';
import { AdminKpi, StatusBadge } from '@/Components/Admin/AdminWidgets';
import { formatDisplayDate } from '@/lib/formatters';

interface AdminUser {
    id: string;
    name: string;
    email: string;
}

interface ActivityLogItem {
    id: string;
    admin_user_id: string | null;
    action: string;
    target_type: string | null;
    target_id: string | null;
    details: Record<string, any> | null;
    ip_address: string | null;
    user_agent: string | null;
    created_at: string;
    admin_user?: AdminUser | null;
}

interface LogsIndexProps {
    logs: {
        data: ActivityLogItem[];
        links: any[];
        current_page: number;
        last_page: number;
    };
    stats: {
        totalLogs: number;
        uniqueAdmins: number;
        todayCount: number;
        userActionsCount: number;
    };
    distinctActions: string[];
    filters: {
        search?: string;
        action?: string;
    };
}

export default function Index({ logs, stats, distinctActions = [], filters }: LogsIndexProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedAction, setSelectedAction] = useState(filters.action || '');
    const [viewPayloadTarget, setViewPayloadTarget] = useState<ActivityLogItem | null>(null);

    // Defensive: the prop must always be an array for .map below.
    const actionOptions = Array.isArray(distinctActions) ? distinctActions : [];
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (searchTimer.current) clearTimeout(searchTimer.current);
        };
    }, []);

    const handleSearch = (query: string) => {
        setSearch(query);
        if (searchTimer.current) clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => {
            router.get(
                route('admin.logs.index'),
                { search: query || undefined, action: selectedAction || undefined },
                { preserveState: true, replace: true }
            );
        }, 400);
    };

    const handleActionFilter = (actionName: string) => {
        setSelectedAction(actionName);
        const nextFilters = { ...filters };
        if (!actionName) {
            delete nextFilters.action;
        } else {
            nextFilters.action = actionName;
        }
        router.get(route('admin.logs.index'), nextFilters, { preserveState: true });
    };

    const getActionTone = (action: string): 'suspended' | 'active' | 'deleted' | 'danger' | 'neutral' => {
        switch (action) {
            case 'user.suspend':
                return 'suspended';
            case 'user.unsuspend':
                return 'active';
            case 'user.soft_delete':
                return 'deleted';
            case 'user.force_delete':
                return 'danger';
            default:
                return 'neutral';
        }
    };

    const columns: Column<ActivityLogItem>[] = [
        {
            key: 'timestamp',
            header: 'Timestamp',
            render: (log) => (
                <div className="font-mono text-xs text-slate-900 font-bold whitespace-nowrap">
                    <div>{formatDisplayDate(log.created_at)}</div>
                    <div className="text-[10px] text-slate-500 font-normal">
                        {new Date(log.created_at).toLocaleTimeString()}
                    </div>
                </div>
            )
        },
        {
            key: 'operator',
            header: 'Admin Operator',
            render: (log) => (
                <div className="flex items-center gap-2.5">
                    <div className="h-7 w-7 bg-slate-100 text-slate-900 font-serif font-bold flex items-center justify-center text-xs border border-slate-300 shrink-0">
                        {log.admin_user?.name ? log.admin_user.name.charAt(0).toUpperCase() : 'S'}
                    </div>
                    <div>
                        <div className="font-bold text-slate-900 text-xs">{log.admin_user?.name || 'System Operator'}</div>
                        <div className="font-mono text-[11px] text-slate-500">{log.admin_user?.email || 'N/A'}</div>
                    </div>
                </div>
            )
        },
        {
            key: 'action',
            header: 'Action Performed',
            render: (log) => (
                <StatusBadge tone={getActionTone(log.action)}>{log.action}</StatusBadge>
            )
        },
        {
            key: 'target',
            header: 'Target & IP Address',
            render: (log) => (
                <div className="font-mono text-xs">
                    <div className="text-slate-900 font-semibold truncate max-w-[200px]">
                        {log.target_type ? log.target_type.split('\\').pop() : 'N/A'}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate max-w-[200px]">
                        IP: {log.ip_address || 'N/A'} | ID: {log.target_id ? `${log.target_id.substring(0, 8)}...` : 'N/A'}
                    </div>
                </div>
            )
        },
        {
            key: 'details',
            header: 'Payload Details',
            align: 'right',
            render: (log) => (
                <div className="flex items-center justify-end font-mono">
                    <button
                        type="button"
                        onClick={() => setViewPayloadTarget(log)}
                        className="px-2.5 py-1 text-[11px] font-bold uppercase border border-slate-300 text-slate-900 bg-white hover:bg-slate-900 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                        title="View JSON Payload"
                    >
                        <Code className="h-3 w-3" />
                        <span>Inspect Payload</span>
                    </button>
                </div>
            )
        }
    ];

    const renderLogCard = (log: ActivityLogItem) => (
        <WidgetShell
            eyebrow="AUDIT EVENT"
            title={log.action}
            actionNode={<StatusBadge tone={getActionTone(log.action)}>{log.action}</StatusBadge>}
        >
            <div className="space-y-3">
                <WidgetRow
                    icon={User}
                    label={log.admin_user?.name || 'System Operator'}
                    meta={log.admin_user?.email || 'N/A'}
                    value={`${formatDisplayDate(log.created_at)}`}
                    sub={new Date(log.created_at).toLocaleTimeString()}
                />
                <WidgetRow
                    icon={Terminal}
                    label={log.target_type ? log.target_type.split('\\').pop() : 'No target'}
                    meta={`IP: ${log.ip_address || 'N/A'}`}
                    value={log.target_id ? `${log.target_id.substring(0, 8)}…` : 'N/A'}
                />

                <div className="pt-3 border-t border-slate-200 flex items-center justify-end font-mono">
                    <button
                        type="button"
                        onClick={() => setViewPayloadTarget(log)}
                        className="px-3 py-1 text-xs font-bold uppercase border border-slate-300 text-slate-900 hover:bg-slate-900 hover:text-white transition-colors inline-flex items-center gap-1 cursor-pointer"
                    >
                        <Code className="h-3 w-3" />
                        <span>Inspect Payload</span>
                    </button>
                </div>
            </div>
        </WidgetShell>
    );

    return (
        <AdminLayout header="Audit Activity Logs">
            <Head title="Admin - Activity Audit Trail" />

            <div className="space-y-6">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">SECURITY & AUDIT TRAIL</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Audit Activity Logs</h2>
                    </div>
                </div>

                {/* 4-KPI Metric Summary Bar */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <AdminKpi label="TOTAL AUDIT LOGS" value={stats.totalLogs} sub="Recorded System Events" icon={FileText} />
                    <AdminKpi label="ACTIVE OPERATORS" value={stats.uniqueAdmins} sub="Unique Admin Accounts" icon={User} />
                    <AdminKpi label="USER GOVERNANCE ACTIONS" value={stats.userActionsCount} sub="Suspensions & Deletions" icon={ShieldAlert} valueTone="text-amber-800" />
                    <AdminKpi label="TODAY'S EVENTS" value={stats.todayCount} sub="Logged in Last 24 Hours" icon={Activity} valueTone="text-emerald-800" />
                </div>

                {/* DataView Table & Grid */}
                <DataView<ActivityLogItem>
                    data={logs.data}
                    columns={columns}
                    cardRenderer={renderLogCard}
                    keyExtractor={(log) => log.id}
                    title="Audit Activity Trail"
                    subtitle="LOGGED SYSTEM EVENTS"
                    searchable={true}
                    searchValue={search}
                    onSearchChange={handleSearch}
                    searchPlaceholder="Search by action, IP, target ID..."
                    emptyMessage="No audit logs recorded matching your criteria."
                    pagination={{
                        current_page: logs.current_page,
                        last_page: logs.last_page,
                        links: logs.links,
                    }}
                    defaultView="list"
                    headerActions={
                        <div className="flex items-center gap-2 font-mono text-xs">
                            <select
                                aria-label="Filter by action"
                                className="form-select-sm"
                                value={selectedAction}
                                onChange={(e) => handleActionFilter(e.target.value)}
                            >
                                <option value="">All Actions</option>
                                {actionOptions.map((act) => (
                                    <option key={act} value={act}>{act}</option>
                                ))}
                            </select>
                        </div>
                    }
                />
            </div>

            {/* Inspect Payload Details Modal */}
            <Modal show={!!viewPayloadTarget} onClose={() => setViewPayloadTarget(null)} maxWidth="lg">
                {viewPayloadTarget && (
                    <div className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">EVENT PAYLOAD INSPECTION</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">
                                    Action Payload Details
                                </h3>
                            </div>
                            <button type="button" onClick={() => setViewPayloadTarget(null)} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-4 font-mono text-xs">
                            <div className="grid grid-cols-2 gap-4 border border-slate-200 bg-slate-50 p-4">
                                <div>
                                    <span className="text-[10px] text-slate-500 uppercase block">EVENT ACTION</span>
                                    <span className="font-bold text-slate-900">{viewPayloadTarget.action}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] text-slate-500 uppercase block">ADMIN OPERATOR</span>
                                    <span className="font-bold text-slate-900">{viewPayloadTarget.admin_user?.email || 'System'}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] text-slate-500 uppercase block">IP ADDRESS</span>
                                    <span className="text-slate-900">{viewPayloadTarget.ip_address || 'N/A'}</span>
                                </div>
                                <div>
                                    <span className="text-[10px] text-slate-500 uppercase block">TARGET ID</span>
                                    <span className="text-slate-900 truncate block">{viewPayloadTarget.target_id || 'N/A'}</span>
                                </div>
                            </div>

                            <div>
                                <span className="text-[10px] text-slate-500 uppercase block mb-1">USER AGENT HEADER</span>
                                <div className="border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700 break-all font-mono">
                                    {viewPayloadTarget.user_agent || 'N/A'}
                                </div>
                            </div>

                            <div>
                                <span className="text-[10px] text-slate-500 uppercase block mb-1">RECORDED JSON DETAILS</span>
                                <pre className="border-2 border-slate-900 bg-slate-900 text-emerald-400 p-4 text-[11px] font-mono overflow-x-auto leading-relaxed max-h-60">
                                    {JSON.stringify(viewPayloadTarget.details || {}, null, 2)}
                                </pre>
                            </div>
                        </div>

                        <div className="pt-2 flex justify-end font-mono">
                            <button
                                type="button"
                                onClick={() => setViewPayloadTarget(null)}
                                className="px-4 py-2 bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold uppercase transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                )}
            </Modal>
        </AdminLayout>
    );
}
