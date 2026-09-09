import AppLayout from '@/Layouts/AppLayout';
import { Head, router, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    AlertCircle,
    Info,
    CheckCircle2,
    ArrowRight,
    Trash2,
    Eye,
    CheckCheck
} from 'lucide-react';
import { useState, useMemo } from 'react';
import DataView, { Column } from '@/Components/DataView';
import { formatDisplayDateTime } from '@/lib/formatters';

interface Insight {
    id: string;
    type: string;
    title: string;
    description: string;
    severity: 'info' | 'warning' | 'critical';
    data: any;
    is_read: boolean;
    is_actionable: boolean;
    action_url: string | null;
    created_at: string;
}

interface InsightSummary {
    total: number;
    unread: number;
    critical: number;
    warning: number;
    info: number;
}

interface Props {
    insights: Insight[];
    summary?: InsightSummary;
    aiInsightsEnabled?: boolean;
}

export default function Index({ insights = [], summary, aiInsightsEnabled }: Props) {
    const pageProps = usePage().props as any;
    const isFeatureEnabled = aiInsightsEnabled ?? pageProps.aiInsightsEnabled ?? true;
    const [selectedTab, setSelectedTab] = useState<'all' | 'unread' | 'critical' | 'warning' | 'info'>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const counts = useMemo(() => ({
        all: summary?.total ?? insights.length,
        unread: summary?.unread ?? insights.filter((i) => !i.is_read).length,
        critical: summary?.critical ?? insights.filter((i) => i.severity === 'critical').length,
        warning: summary?.warning ?? insights.filter((i) => i.severity === 'warning').length,
        info: summary?.info ?? insights.filter((i) => i.severity === 'info').length,
    }), [insights, summary]);

    const getSeverityBadge = (severity: string) => {
        switch (severity) {
            case 'critical':
                return {
                    icon: <AlertCircle className="h-4 w-4 text-rose-700 shrink-0" />,
                    bg: 'bg-rose-50 border-rose-300 text-rose-900',
                    label: 'CRITICAL'
                };
            case 'warning':
                return {
                    icon: <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />,
                    bg: 'bg-amber-50 border-amber-300 text-amber-900',
                    label: 'WARNING'
                };
            default:
                return {
                    icon: <Info className="h-4 w-4 text-slate-900 shrink-0" />,
                    bg: 'bg-slate-100 border-slate-300 text-slate-900',
                    label: 'INFO'
                };
        }
    };

    const markAsRead = (id: string) => {
        router.patch(route('insights.read', id), {}, { preserveScroll: true });
    };

    const markAllAsRead = () => {
        router.post(route('insights.mark-all-read'), {}, { preserveScroll: true });
    };

    const dismiss = (id: string) => {
        router.delete(route('insights.destroy', id), { preserveScroll: true });
    };

    const filteredInsights = useMemo(() => {
        let list = insights;
        if (selectedTab === 'unread') list = list.filter((item) => !item.is_read);
        else if (selectedTab === 'critical') list = list.filter((item) => item.severity === 'critical');
        else if (selectedTab === 'warning') list = list.filter((item) => item.severity === 'warning');
        else if (selectedTab === 'info') list = list.filter((item) => item.severity === 'info');

        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase();
            list = list.filter((item) =>
                item.title.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q) ||
                item.type.toLowerCase().includes(q)
            );
        }
        return list;
    }, [insights, selectedTab, searchQuery]);

    // DataView List Mode Columns
    const columns: Column<Insight>[] = [
        {
            key: 'severity',
            header: 'Severity',
            render: (item) => {
                const badge = getSeverityBadge(item.severity);
                return (
                    <div className="flex items-center gap-2">
                        {badge.icon}
                        <span className={`text-[10px] font-mono font-bold border px-1.5 py-0.5 uppercase ${badge.bg}`}>
                            {badge.label}
                        </span>
                    </div>
                );
            }
        },
        {
            key: 'title',
            header: 'Insight & Details',
            render: (item) => (
                <div className="space-y-0.5 max-w-xl">
                    <div className="flex items-center gap-2">
                        <span className={`text-xs font-serif font-bold ${item.is_read ? 'text-slate-600' : 'text-slate-900'}`}>
                            {item.title}
                        </span>
                        {!item.is_read && (
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0" title="Unread" />
                        )}
                    </div>
                    <p className="text-[11px] font-sans text-slate-500 line-clamp-1">
                        {item.description}
                    </p>
                </div>
            )
        },
        {
            key: 'date',
            header: 'Timestamp',
            render: (item) => (
                <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
                    {formatDisplayDateTime(item.created_at)}
                </span>
            )
        },
        {
            key: 'status',
            header: 'Status',
            render: (item) => (
                <span className={`text-[10px] font-mono font-bold border px-2 py-0.5 uppercase ${
                    item.is_read
                        ? 'border-slate-200 text-slate-400 bg-slate-50'
                        : 'border-emerald-300 text-emerald-800 bg-emerald-50'
                }`}>
                    {item.is_read ? 'READ' : 'UNREAD'}
                </span>
            )
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (item) => (
                <div className="flex items-center justify-end gap-1 font-mono text-xs">
                    {item.is_actionable && item.action_url && (
                        <button
                            type="button"
                            onClick={() => router.visit(item.action_url!)}
                            className="p-1.5 text-slate-900 hover:text-slate-900 border border-slate-300 hover:border-slate-900 transition-colors inline-flex items-center gap-1 cursor-pointer bg-white"
                            title="Take Action"
                        >
                            <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                    )}
                    {!item.is_read && (
                        <button
                            type="button"
                            onClick={() => markAsRead(item.id)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer bg-white"
                            title="Mark as read"
                            aria-label={`Mark as read: ${item.title}`}
                        >
                            <Eye className="h-3.5 w-3.5" />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={() => dismiss(item.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer bg-white"
                        title="Dismiss Alert"
                        aria-label={`Dismiss ${item.title}`}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            )
        }
    ];

    // DataView Card Mode Renderer
    const renderInsightCard = (item: Insight) => {
        const badge = getSeverityBadge(item.severity);
        return (
            <div
                className={`border-2 border-slate-900 p-6 space-y-4 flex flex-col justify-between h-full transition-colors ${
                    item.is_read ? 'bg-slate-50 border-slate-300' : 'bg-white'
                }`}
            >
                <div className="space-y-3">
                    <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
                        <div className="flex items-center gap-3">
                            <div className="p-2 border border-slate-300 bg-white">
                                {badge.icon}
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <h4 className={`font-serif font-bold text-base line-clamp-1 ${item.is_read ? 'text-slate-700' : 'text-slate-900'}`}>
                                        {item.title}
                                    </h4>
                                    {!item.is_read && (
                                        <span className="h-2 w-2 rounded-full bg-emerald-600 shrink-0" title="Unread" />
                                    )}
                                </div>
                                <span className={`text-[10px] font-mono font-bold border px-1.5 py-0.2 uppercase block mt-1 w-fit ${badge.bg}`}>
                                    {badge.label}
                                </span>
                            </div>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">
                            {formatDisplayDateTime(item.created_at)}
                        </span>
                    </div>

                    <p className="text-xs font-sans text-slate-700 leading-relaxed">
                        {item.description}
                    </p>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between font-mono text-xs">
                    <div className="flex items-center gap-3">
                        {item.is_actionable && item.action_url && (
                            <button
                                type="button"
                                onClick={() => router.visit(item.action_url!)}
                                className="font-bold text-slate-900 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                                <span>Take Action</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                        )}
                        {!item.is_read && (
                            <button
                                type="button"
                                onClick={() => markAsRead(item.id)}
                                className="text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                            >
                                <Eye className="h-3.5 w-3.5" />
                                <span>Mark read</span>
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => dismiss(item.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer bg-white"
                        title="Dismiss Alert"
                        aria-label={`Dismiss notification: ${item.title}`}
                    >
                        <Trash2 className="h-3.5 w-3.5" />
                    </button>
                </div>
            </div>
        );
    };

    return (
        <AppLayout header="Notifications & Insights">
            <Head title="Notifications & Insights" />

            <div className="space-y-6">
                {/* Header Title Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">AUDITED INTELLIGENCE</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Notifications & Insights</h2>
                    </div>

                    {counts.unread > 0 && (
                        <div className="flex items-center gap-2 font-mono text-xs w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={markAllAsRead}
                                className="px-3 py-2.5 bg-white border border-slate-300 hover:border-slate-900 text-slate-900 font-bold uppercase transition-colors inline-flex items-center justify-center cursor-pointer w-full sm:w-auto"
                            >
                                <CheckCheck className="h-4 w-4 mr-1.5" />
                                <span>Mark All Read</span>
                            </button>
                        </div>
                    )}
                </div>

                {!isFeatureEnabled && (
                    <div className="p-4 bg-amber-50 border-2 border-slate-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-amber-200 text-amber-900 font-bold uppercase tracking-wider text-[10px]">
                                FEATURE LOCKED
                            </span>
                            <span className="text-slate-800 font-bold">
                                Automated AI Spending Insights and Anomaly Detection are available on Pro and Premium plans.
                            </span>
                        </div>
                        <span className="text-slate-600 text-[11px] italic">
                            Upgrade to Pro for real-time AI rules engine alerts.
                        </span>
                    </div>
                )}

                {/* Standard 4-KPI Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            TOTAL INTELLIGENCE
                        </span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {counts.all}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Active Signals Tracked
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            UNREAD ALERTS
                        </span>
                        <p className={`font-mono text-xl sm:text-3xl font-bold tabular-nums truncate ${counts.unread > 0 ? 'text-emerald-800' : 'text-slate-900'}`}>
                            {counts.unread}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Pending User Review
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            CRITICAL ATTENTION
                        </span>
                        <p className={`font-mono text-xl sm:text-3xl font-bold tabular-nums truncate ${counts.critical > 0 ? 'text-rose-700' : 'text-slate-900'}`}>
                            {counts.critical}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Immediate Risks
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            SYSTEM WARNINGS
                        </span>
                        <p className={`font-mono text-xl sm:text-3xl font-bold tabular-nums truncate ${counts.warning > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
                            {counts.warning}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Budget & Target Deviations
                        </span>
                    </div>
                </div>

                {/* Detached Status / Type Filter Tabs Bar */}
                <div className="border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs scrollbar-none flex-nowrap">
                        {[
                            { key: 'all', label: `All (${counts.all})` },
                            { key: 'unread', label: `Unread (${counts.unread})` },
                            { key: 'critical', label: `Critical (${counts.critical})` },
                            { key: 'warning', label: `Warnings (${counts.warning})` },
                            { key: 'info', label: `Info (${counts.info})` },
                        ].map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setSelectedTab(tab.key as any)}
                                aria-pressed={selectedTab === tab.key}
                                className={`px-3 py-1.5 font-bold uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    selectedTab === tab.key
                                        ? 'border-slate-900 bg-slate-900 text-white'
                                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* DataView Component (List & Card View Modes) */}
                <DataView<Insight>
                    data={filteredInsights}
                    columns={columns}
                    cardRenderer={renderInsightCard}
                    keyExtractor={(item) => item.id}
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search alerts and intelligence..."
                    emptyMessage="All clear! No alerts matching criteria."
                    defaultView="list"
                />
            </div>
        </AppLayout>
    );
}