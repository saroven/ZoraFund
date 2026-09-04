import AppLayout from '@/Layouts/AppLayout';
import { Head, router } from '@inertiajs/react';
import { 
    AlertTriangle, 
    AlertCircle, 
    Info, 
    CheckCircle2, 
    ArrowRight, 
    Trash2,
    Eye
} from 'lucide-react';
import { useState, useMemo } from 'react';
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

interface Props {
    insights: Insight[];
}

export default function Index({ insights = [] }: Props) {
    const [selectedTab, setSelectedTab] = useState<'all' | 'unread' | 'critical' | 'warning' | 'info'>('all');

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

    const dismiss = (id: string) => {
        router.delete(route('insights.destroy', id), { preserveScroll: true });
    };

    const formatDate = (dateString: string) => {
        return formatDisplayDateTime(dateString);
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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">AUDITED INTELLIGENCE</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Notifications & Insights</h2>
                    </div>
                </div>

                {/* Filter Toolbar */}
                <div className="flex items-center border border-slate-900 text-xs font-mono overflow-x-auto no-scrollbar">
                    <button
                        onClick={() => setSelectedTab('all')}
                        aria-pressed={selectedTab === 'all'}
                        className={`px-4 py-2.5 uppercase font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            selectedTab === 'all' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        All ({insights.length})
                    </button>
                    <button
                        onClick={() => setSelectedTab('unread')}
                        aria-pressed={selectedTab === 'unread'}
                        className={`px-4 py-2.5 uppercase font-bold transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                            selectedTab === 'unread' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        <span>Unread</span>
                        {unreadCount > 0 && (
                            <span className="px-1.5 py-0.5 bg-emerald-500 text-white text-[10px]">
                                {unreadCount}
                            </span>
                        )}
                    </button>
                    <button
                        onClick={() => setSelectedTab('critical')}
                        aria-pressed={selectedTab === 'critical'}
                        className={`px-4 py-2.5 uppercase font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            selectedTab === 'critical' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        Critical
                    </button>
                    <button
                        onClick={() => setSelectedTab('warning')}
                        aria-pressed={selectedTab === 'warning'}
                        className={`px-4 py-2.5 uppercase font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            selectedTab === 'warning' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        Warnings
                    </button>
                    <button
                        onClick={() => setSelectedTab('info')}
                        aria-pressed={selectedTab === 'info'}
                        className={`px-4 py-2.5 uppercase font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            selectedTab === 'info' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        Info
                    </button>
                </div>

                {/* Notifications Cards Container */}
                <div className="space-y-4">
                    {filteredInsights.length === 0 ? (
                        <div className="border-2 border-slate-900 bg-white p-16 text-center space-y-3 font-mono">
                            <div className="h-12 w-12 border border-slate-900 bg-background text-slate-900 mx-auto flex items-center justify-center">
                                <CheckCircle2 className="h-6 w-6" />
                            </div>
                            <h3 className="font-serif text-xl font-bold text-slate-900">All clear! No alerts matching criteria.</h3>
                            <p className="text-xs text-slate-600 max-w-sm mx-auto font-sans">
                                You are up to date. New automated portfolio alerts and spending insights will appear here.
                            </p>
                        </div>
                    ) : (
                        filteredInsights.map((insight) => {
                            const badge = getSeverityBadge(insight.severity);

                            return (
                                <div 
                                    key={insight.id} 
                                    className={`border-2 border-slate-900 p-6 space-y-4 transition-colors ${
                                        insight.is_read ? 'bg-background border-slate-300' : 'bg-white'
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex items-center gap-3">
                                            {badge.icon}
                                            <div>
                                                <h4 className="font-serif font-bold text-slate-900 text-base">
                                                    {insight.title}
                                                </h4>
                                                <span className="text-[10px] font-mono font-bold border border-slate-300 px-2 py-0.5 uppercase bg-white block mt-1 w-fit">
                                                    {badge.label}
                                                </span>
                                            </div>
                                        </div>
                                        <span className="text-xs font-mono text-slate-500 shrink-0">
                                            {formatDate(insight.created_at)}
                                        </span>
                                    </div>

                                    <p className="text-xs font-sans text-slate-700 leading-relaxed">
                                        {insight.description}
                                    </p>
                                    
                                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between font-mono text-xs">
                                        <div className="flex items-center gap-4">
                                            {insight.is_actionable && insight.action_url && (
                                                <button 
                                                    onClick={() => router.visit(insight.action_url!)}
                                                    className="font-bold text-slate-900 hover:underline flex items-center gap-1 cursor-pointer"
                                                >
                                                    <span>Take Action</span>
                                                    <ArrowRight className="h-3.5 w-3.5" />
                                                </button>
                                            )}
                                            {!insight.is_read && (
                                                <button 
                                                    onClick={() => markAsRead(insight.id)}
                                                    className="text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    <span>Mark as read</span>
                                                </button>
                                            )}
                                        </div>

                                        <button 
                                            onClick={() => dismiss(insight.id)}
                                            className="p-1 text-slate-400 hover:text-rose-700 cursor-pointer"
                                            title="Dismiss Notification"
                                            aria-label={`Dismiss notification: ${insight.title}`}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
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
