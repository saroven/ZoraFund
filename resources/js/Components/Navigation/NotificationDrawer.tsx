import { Dialog, DialogPanel, DialogBackdrop, DialogTitle } from '@headlessui/react';
import { usePage, router, Link } from '@inertiajs/react';
import {
    Bell,
    AlertTriangle,
    AlertCircle,
    Info,
    CheckCircle2,
    ArrowRight,
    Trash2,
    Eye,
    X
} from 'lucide-react';

interface Insight {
    id: string;
    type: string;
    title: string;
    description: string;
    severity: 'info' | 'warning' | 'critical';
    is_read: boolean;
    is_actionable: boolean;
    action_url: string | null;
    created_at: string;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export default function NotificationDrawer({ isOpen, onClose }: Props) {
    const { globalInsights = [], unreadInsightsCount = 0 } = usePage().props as any;

    const getSeverityBadge = (severity: string) => {
        switch (severity) {
            case 'critical':
                return {
                    icon: <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />,
                    bg: 'bg-rose-50 border-rose-100 text-rose-700',
                    label: 'Critical'
                };
            case 'warning':
                return {
                    icon: <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />,
                    bg: 'bg-amber-50 border-amber-100 text-amber-700',
                    label: 'Warning'
                };
            default:
                return {
                    icon: <Info className="h-4 w-4 text-blue-500 shrink-0" />,
                    bg: 'bg-blue-50 border-blue-100 text-blue-700',
                    label: 'Info'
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
                        <DialogPanel className="pointer-events-auto w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between">
                            {/* Header */}
                            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <div className="h-9 w-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold relative">
                                        <Bell className="h-4 w-4" />
                                        {unreadInsightsCount > 0 && (
                                            <span className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-rose-500 text-[9px] font-black text-white flex items-center justify-center ring-2 ring-white">
                                                {unreadInsightsCount}
                                            </span>
                                        )}
                                    </div>
                                    <div>
                                        <DialogTitle className="text-base font-bold text-slate-900 tracking-tight">
                                            Notifications & Insights
                                        </DialogTitle>
                                        <p className="text-[11px] text-slate-500 font-medium">
                                            {unreadInsightsCount} unread financial recommendations
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            {/* Notifications List */}
                            <div className="flex-1 overflow-y-auto p-6 space-y-4 no-scrollbar">
                                {globalInsights.length === 0 ? (
                                    <div className="py-16 text-center space-y-3">
                                        <div className="h-12 w-12 rounded-full bg-emerald-50 text-emerald-500 mx-auto flex items-center justify-center">
                                            <CheckCircle2 className="h-6 w-6" />
                                        </div>
                                        <h4 className="text-sm font-bold text-slate-900">All caught up!</h4>
                                        <p className="text-xs text-slate-500 max-w-xs mx-auto">
                                            No active alerts or recommendations at this time.
                                        </p>
                                    </div>
                                ) : (
                                    globalInsights.map((insight: Insight) => {
                                        const badge = getSeverityBadge(insight.severity);

                                        return (
                                            <div
                                                key={insight.id}
                                                className={`p-4 rounded-2xl border transition-all ${
                                                    insight.is_read
                                                        ? 'bg-slate-50/60 border-slate-200/80 opacity-75'
                                                        : 'bg-white border-slate-200 shadow-xs'
                                                }`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex items-center gap-2">
                                                        {badge.icon}
                                                        <h5 className={`text-xs font-bold ${insight.is_read ? 'text-slate-700' : 'text-slate-900'}`}>
                                                            {insight.title}
                                                        </h5>
                                                    </div>
                                                    <span className="text-[10px] text-slate-400 font-medium whitespace-nowrap">
                                                        {formatDate(insight.created_at)}
                                                    </span>
                                                </div>

                                                <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                                                    {insight.description}
                                                </p>

                                                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        {insight.is_actionable && insight.action_url && (
                                                            <button
                                                                onClick={() => { onClose(); router.visit(insight.action_url!); }}
                                                                className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                                                            >
                                                                <span>Take Action</span>
                                                                <ArrowRight className="h-3 w-3" />
                                                            </button>
                                                        )}
                                                        {!insight.is_read && (
                                                            <button
                                                                onClick={() => markAsRead(insight.id)}
                                                                className="text-[11px] font-semibold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                                                            >
                                                                <Eye className="h-3 w-3" />
                                                                <span>Mark read</span>
                                                            </button>
                                                        )}
                                                    </div>
                                                    <button
                                                        onClick={() => dismiss(insight.id)}
                                                        className="p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                                                        title="Dismiss"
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
                            <div className="p-4 border-t border-slate-100 bg-slate-50/80 text-center">
                                <Link
                                    href={route('insights.index')}
                                    onClick={onClose}
                                    className="text-xs font-bold text-indigo-600 hover:text-indigo-700 hover:underline inline-flex items-center gap-1"
                                >
                                    <span>View All Notifications Page</span>
                                    <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </DialogPanel>
                    </div>
                </div>
            </div>
        </Dialog>
    );
}
