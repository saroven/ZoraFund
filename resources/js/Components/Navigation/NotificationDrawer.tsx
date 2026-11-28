import { Dialog, DialogPanel, DialogBackdrop, DialogTitle } from '@headlessui/react';
import { usePage, router, Link } from '@inertiajs/react';
import { useState } from 'react';
import {
    Bell,
    AlertTriangle,
    AlertCircle,
    Info,
    CheckCircle2,
    ArrowRight,
    Trash2,
    Eye,
    X,
    CalendarClock
} from 'lucide-react';
import { formatDisplayDate } from '@/lib/formatters';
import { useCurrency } from '@/hooks/useCurrency';

interface Insight {
    id: string;
    type: string;
    title: string;
    description: string;
    severity: 'info' | 'warning' | 'critical';
    is_read: boolean;
    is_actionable: boolean;
    action_label?: string;
    action_url?: string;
    created_at: string;
}

interface DueItem {
    type: string;
    payable_type: string;
    payable_id: string;
    title: string;
    amount: number | null;
    due_date: string;
    days_until_due: number;
    is_overdue: boolean;
    severity: string;
    action_url: string | null;
    meta?: string | null;
}

interface NotificationDrawerProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function NotificationDrawer({ isOpen, onClose }: NotificationDrawerProps) {
    const { format } = useCurrency();
    const { globalInsights = [], unreadInsightsCount = 0, unreadNotificationsCount = 0, upcomingDue = [] } = usePage().props as any;
    const [tab, setTab] = useState<'alerts' | 'due'>('alerts');
    const totalUnread = (unreadInsightsCount || 0) + (unreadNotificationsCount || 0);

    const markAllRead = () => {
        if (unreadNotificationsCount > 0) {
            router.post(route('notifications.mark-all-read'), {}, { preserveScroll: true });
        }
        if (unreadInsightsCount > 0) {
            router.post(route('insights.mark-all-read'), {}, { preserveScroll: true });
        }
    };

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
        return new Date(dateString).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    return (
        <Dialog open={isOpen} onClose={onClose} className="relative z-50">
            {/* Backdrop */}
            <DialogBackdrop className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" />

            <div className="fixed inset-0 overflow-hidden">
                <div className="absolute inset-0 overflow-hidden">
                    <div className="pointer-events-none fixed inset-y-0 right-0 flex max-w-full pl-10">
                        <DialogPanel className="pointer-events-auto w-screen max-w-md bg-white border-l border-slate-200 shadow-2xl flex flex-col justify-between font-sans">
                            {/* Header */}
                            <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="h-9 w-9 rounded-lg bg-slate-900 text-white font-serif font-bold text-base flex items-center justify-center relative">
                                        Z
                                        {unreadInsightsCount > 0 && (
                                            <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                                        )}
                                    </div>
                                    <div>
                                        <DialogTitle className="font-serif text-lg font-bold text-slate-900 tracking-tight">
                                            Financial Alerts & Insights
                                        </DialogTitle>
                                        <p className="text-xs text-slate-500">
                                            {unreadInsightsCount} unread alerts • {(upcomingDue as DueItem[]).length} due soon
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 cursor-pointer transition-colors"
                                    aria-label="Close notification drawer"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {/* Tabs: same token as Insights filter tabs */}
                            <div className="px-6 pt-4 flex items-center justify-between gap-2 text-xs">
                                <div className="flex items-center gap-2">
                                    {([
                                        { key: 'alerts', label: `Alerts (${unreadInsightsCount})` },
                                        { key: 'due', label: `Due (${(upcomingDue as DueItem[]).length})` },
                                    ] as const).map((t) => (
                                        <button
                                            key={t.key}
                                            type="button"
                                            onClick={() => setTab(t.key)}
                                            aria-pressed={tab === t.key}
                                            className={`px-3 py-1.5 rounded-lg font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                                                tab === t.key
                                                    ? 'border-slate-900 bg-slate-900 text-white'
                                                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                                            }`}
                                        >
                                            {t.label}
                                        </button>
                                    ))}
                                </div>

                                {totalUnread > 0 && (
                                    <button
                                        type="button"
                                        onClick={markAllRead}
                                        className="text-[11px] font-mono font-bold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                                    >
                                        Mark All Read
                                    </button>
                                )}
                            </div>

                            {/* Due list */}
                            {tab === 'due' ? (
                            <div className="flex-1 overflow-y-auto p-6 space-y-3 font-mono text-xs">
                                {(upcomingDue as DueItem[]).length === 0 ? (
                                    <div className="py-16 text-center space-y-3">
                                        <div className="h-12 w-12 border border-slate-900 bg-background text-slate-900 mx-auto flex items-center justify-center">
                                            <CheckCircle2 className="h-6 w-6" />
                                        </div>
                                        <h4 className="font-serif text-lg font-bold text-slate-900">Nothing due</h4>
                                        <p className="text-xs text-slate-500 max-w-xs mx-auto">
                                            No commitments due in your reminder window.
                                        </p>
                                    </div>
                                ) : (
                                    (upcomingDue as DueItem[]).map((d) => (
                                        <div key={`${d.payable_type}-${d.payable_id}-${d.due_date}`} className="p-4 border border-slate-200 bg-background space-y-2">
                                            <div className="flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <CalendarClock className={`h-4 w-4 shrink-0 ${d.is_overdue ? 'text-rose-700' : 'text-slate-900'}`} />
                                                    <span className="font-bold text-slate-900 truncate">{d.title}</span>
                                                </div>
                                                <span className={`text-[10px] font-bold border px-1.5 py-0.5 uppercase shrink-0 ${d.is_overdue ? 'border-rose-300 bg-rose-50 text-rose-900' : 'border-slate-300 bg-white text-slate-700'}`}>
                                                    {d.is_overdue ? `Overdue ${Math.abs(d.days_until_due)}d` : d.days_until_due === 0 ? 'Today' : `In ${d.days_until_due}d`}
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-slate-500">
                                                {d.amount != null ? format(d.amount) : '—'} • Due {formatDisplayDate(d.due_date)} • <span className="capitalize">{d.meta ?? d.payable_type}</span>
                                            </p>
                                            {d.action_url && (
                                                <button
                                                    type="button"
                                                    onClick={() => { onClose(); router.visit(d.action_url!); }}
                                                    className="font-bold text-slate-900 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                                >
                                                    <span>Settle</span>
                                                    <ArrowRight className="h-3 w-3" />
                                                </button>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                            ) : (
                            <>

                            {/* Notifications List */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-4 font-mono text-xs">
                                {globalInsights.length === 0 ? (
                                    <div className="py-16 text-center space-y-3">
                                        <div className="h-12 w-12 border border-slate-900 bg-background text-slate-900 mx-auto flex items-center justify-center">
                                            <CheckCircle2 className="h-6 w-6" />
                                        </div>
                                        <h4 className="font-serif text-lg font-bold text-slate-900">All caught up</h4>
                                        <p className="text-xs text-slate-500 max-w-xs mx-auto">
                                            No pending notifications or financial alerts at this time.
                                        </p>
                                    </div>
                                ) : (
                                    globalInsights.map((insight: Insight) => {
                                        const badge = getSeverityBadge(insight.severity);

                                        return (
                                            <div
                                                key={insight.id}
                                                className={`p-4 border-2 border-slate-900 space-y-3 ${
                                                    insight.is_read
                                                        ? 'bg-background border-slate-300 text-slate-600'
                                                        : 'bg-white text-slate-900'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex items-center gap-2">
                                                        {badge.icon}
                                                        <h5 className="font-bold text-slate-900 text-xs">
                                                            {insight.title}
                                                        </h5>
                                                    </div>
                                                    <span className="text-[10px] text-slate-500 whitespace-nowrap">
                                                        {formatDate(insight.created_at)}
                                                    </span>
                                                </div>

                                                <p className="text-xs font-sans text-slate-700 leading-relaxed">
                                                    {insight.description}
                                                </p>

                                                <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        {insight.is_actionable && insight.action_url && (
                                                            <button
                                                                onClick={() => { onClose(); router.visit(insight.action_url!); }}
                                                                className="text-xs font-bold text-slate-900 hover:underline flex items-center gap-1 cursor-pointer"
                                                            >
                                                                <span>Take Action</span>
                                                                <ArrowRight className="h-3 w-3" />
                                                            </button>
                                                        )}
                                                        {!insight.is_read && (
                                                            <button
                                                                onClick={() => markAsRead(insight.id)}
                                                                className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                                                            >
                                                                <Eye className="h-3 w-3" />
                                                                <span>Mark Read</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                    <button
                                                        onClick={() => dismiss(insight.id)}
                                                        className="p-1 text-slate-400 hover:text-rose-700 cursor-pointer"
                                                        title="Dismiss"
                                                        aria-label="Dismiss notification"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                            </div>

                            {/* Footer */}
                            <div className="p-4 border-t border-slate-200 bg-background text-center font-mono text-xs">
                                <div className="flex items-center justify-center gap-4">
                                    <Link
                                        href={route('insights.index')}
                                        onClick={onClose}
                                        className="font-bold text-slate-900 uppercase tracking-wider hover:underline inline-flex items-center gap-1"
                                    >
                                        <span>All Alerts</span>
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </Link>
                                    <Link
                                        href={route('recurring.index')}
                                        onClick={onClose}
                                        className="font-bold text-slate-900 uppercase tracking-wider hover:underline inline-flex items-center gap-1"
                                    >
                                        <span>Settle Due</span>
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </Link>
                                </div>
                            </div>
                            </>
                            )}
                        </DialogPanel>
                    </div>
                </div>
            </div>
        </Dialog>
    );
}
