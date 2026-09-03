import AppLayout from '@/Layouts/AppLayout';
import { Head, router } from '@inertiajs/react';
import { 
    Bell, 
    AlertTriangle, 
    AlertCircle, 
    Info, 
    CheckCircle2, 
    ArrowRight, 
    Trash2,
    Eye,
    SlidersHorizontal,
    X
} from 'lucide-react';
import { useState, useMemo } from 'react';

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

interface Props {
    insights: Insight[];
}

export default function Index({ insights = [] }: Props) {
    const [selectedTab, setSelectedTab] = useState<'all' | 'unread' | 'critical' | 'warning' | 'info'>('all');

    const getSeverityBadge = (severity: string) => {
        switch (severity) {
            case 'critical':
                return {
                    icon: <AlertCircle className="h-5 w-5 text-rose-500 shrink-0" />,
                    bg: 'bg-rose-50 border-rose-100 text-rose-700',
                    border: 'border-l-rose-500',
                    label: 'Critical Alert'
                };
            case 'warning':
                return {
                    icon: <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />,
                    bg: 'bg-amber-50 border-amber-100 text-amber-700',
                    border: 'border-l-amber-500',
                    label: 'Warning Recommendation'
                };
            default:
                return {
                    icon: <Info className="h-5 w-5 text-blue-500 shrink-0" />,
                    bg: 'bg-blue-50 border-blue-100 text-blue-700',
                    border: 'border-l-blue-500',
                    label: 'Financial Insights'
                };
        }
    };

    const markAsRead = (id: string) => {
        router.patch(route('insights.read', id), {}, { preserveScroll: true });
    };

    const dismiss = (id: string) => {
        router.delete(route('insights.destroy', id), { preserveScroll: true });
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const filteredInsights = useMemo(() => {
        return insights.filter((item) => {
            if (selectedTab === 'unread') return !item.is_read;
            if (selectedTab === 'critical') return item.severity === 'critical';
            if (selectedTab === 'warning') return item.severity === 'warning';
            if (selectedTab === 'info') return item.severity === 'info';
            return true;
        });
    }, [insights, selectedTab]);

    const unreadCount = useMemo(() => {
        return insights.filter(i => !i.is_read).length;
    }, [insights]);

    return (
        <AppLayout header="Notifications & Insights">
            <Head title="Notifications & Insights" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Notifications & Insights</h2>
                        <p className="text-xs text-slate-500 mt-0.5">Automated wealth alerts, cash flow warnings, and intelligent portfolio suggestions</p>
                    </div>
                </div>

                {/* Filter Toolbar */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center gap-1 p-1 bg-slate-100/80 rounded-2xl overflow-x-auto no-scrollbar text-xs font-semibold">
                        <button
                            onClick={() => setSelectedTab('all')}
                            className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                                selectedTab === 'all'
                                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            All Notifications ({insights.length})
                        </button>
                        <button
                            onClick={() => setSelectedTab('unread')}
                            className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                                selectedTab === 'unread'
                                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            <span>Unread</span>
                            {unreadCount > 0 && (
                                <span className="h-4 px-1.5 rounded-full bg-rose-500 text-[10px] font-black text-white">
                                    {unreadCount}
                                </span>
                            )}
                        </button>
                        <button
                            onClick={() => setSelectedTab('critical')}
                            className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                                selectedTab === 'critical'
                                    ? 'bg-white text-rose-600 shadow-xs font-bold'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            Critical
                        </button>
                        <button
                            onClick={() => setSelectedTab('warning')}
                            className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                                selectedTab === 'warning'
                                    ? 'bg-white text-amber-600 shadow-xs font-bold'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            Warnings
                        </button>
                        <button
                            onClick={() => setSelectedTab('info')}
                            className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
                                selectedTab === 'info'
                                    ? 'bg-white text-blue-600 shadow-xs font-bold'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            Info
                        </button>
                    </div>
                </div>

                {/* Notifications Cards Container */}
                <div className="space-y-4">
                    {filteredInsights.length === 0 ? (
                        <div className="bg-white rounded-3xl border border-slate-200/80 p-16 text-center space-y-3">
                            <div className="h-14 w-14 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mx-auto">
                                <CheckCircle2 className="h-7 w-7" />
                            </div>
                            <h3 className="text-base font-bold text-slate-900">All clear! No alerts matching criteria.</h3>
                            <p className="text-xs text-slate-500 max-w-sm mx-auto">
                                You are up to date. New automated portfolio alerts and spending insights will appear here.
                            </p>
                        </div>
                    ) : (
                        filteredInsights.map((insight) => {
                            const badge = getSeverityBadge(insight.severity);

                            return (
                                <div 
                                    key={insight.id} 
                                    className={`bg-white rounded-3xl border border-slate-200/80 border-l-4 p-6 shadow-xs transition-all ${badge.border} ${
                                        insight.is_read ? 'bg-slate-50/60 opacity-80' : ''
                                    }`}
                                >
                                    <div className="flex items-start gap-4">
                                        <div className="mt-0.5 shrink-0">
                                            {badge.icon}
                                        </div>
                                        <div className="flex-1">
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5">
                                                    <h4 className={`text-sm font-bold ${insight.is_read ? 'text-slate-700' : 'text-slate-900'}`}>
                                                        {insight.title}
                                                    </h4>
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${badge.bg}`}>
                                                        {badge.label}
                                                    </span>
                                                    {!insight.is_read && (
                                                        <span className="h-2 w-2 rounded-full bg-indigo-600" />
                                                    )}
                                                </div>
                                                <span className="text-xs text-slate-400 font-medium">
                                                    {formatDate(insight.created_at)}
                                                </span>
                                            </div>

                                            <p className={`mt-2 text-xs leading-relaxed ${insight.is_read ? 'text-slate-500' : 'text-slate-600'}`}>
                                                {insight.description}
                                            </p>
                                            
                                            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                                                <div className="flex items-center gap-4">
                                                    {insight.is_actionable && insight.action_url && (
                                                        <button 
                                                            onClick={() => router.visit(insight.action_url!)}
                                                            className="flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                                                        >
                                                            <span>Take Action</span>
                                                            <ArrowRight className="h-3.5 w-3.5" />
                                                        </button>
                                                    )}
                                                    {!insight.is_read && (
                                                        <button 
                                                            onClick={() => markAsRead(insight.id)}
                                                            className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                                                        >
                                                            <Eye className="h-3.5 w-3.5" />
                                                            <span>Mark as read</span>
                                                        </button>
                                                    )}
                                                </div>

                                                <button 
                                                    onClick={() => dismiss(insight.id)}
                                                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                                    title="Dismiss Notification"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
