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
    Eye
} from 'lucide-react';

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

export default function Index({ insights }: Props) {
    const getSeverityIcon = (severity: string) => {
        switch (severity) {
            case 'critical': return <AlertCircle className="h-6 w-6 text-red-500" />;
            case 'warning': return <AlertTriangle className="h-6 w-6 text-amber-500" />;
            case 'info': return <Info className="h-6 w-6 text-blue-500" />;
            default: return <Bell className="h-6 w-6 text-slate-500" />;
        }
    };

    const getSeverityClasses = (severity: string, isRead: boolean) => {
        if (isRead) return 'border-slate-200 bg-white opacity-75';
        
        switch (severity) {
            case 'critical': return 'border-red-200 bg-red-50/30';
            case 'warning': return 'border-amber-200 bg-amber-50/30';
            case 'info': return 'border-blue-200 bg-blue-50/30';
            default: return 'border-slate-200 bg-white';
        }
    };

    const markAsRead = (id: string) => {
        router.patch(route('insights.read', id));
    };

    const dismiss = (id: string) => {
        router.delete(route('insights.destroy', id));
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
        <AppLayout header="Insights & Alerts">
            <Head title="Insights & Alerts" />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Financial Insights</h2>
                    <p className="text-slate-500">Intelligent alerts and recommendations based on your spending patterns</p>
                </div>
            </div>

            <div className="space-y-4 max-w-4xl">
                {insights.length === 0 ? (
                    <div className="card p-12 text-center">
                        <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle2 className="h-8 w-8 text-green-400" />
                        </div>
                        <h3 className="text-lg font-bold text-slate-900">All clear!</h3>
                        <p className="text-slate-500 mt-1">No new insights or alerts at this time.</p>
                    </div>
                ) : (
                    insights.map((insight) => (
                        <div 
                            key={insight.id} 
                            className={`card p-6 border-l-4 transition-all duration-300 ${getSeverityClasses(insight.severity, insight.is_read)}`}
                            style={{ borderLeftColor: insight.severity === 'critical' ? '#ef4444' : insight.severity === 'warning' ? '#f59e0b' : insight.severity === 'info' ? '#3b82f6' : '#94a3b8' }}
                        >
                            <div className="flex items-start gap-4">
                                <div className="mt-1">
                                    {getSeverityIcon(insight.severity)}
                                </div>
                                <div className="flex-1">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <h4 className={`font-bold ${insight.is_read ? 'text-slate-600' : 'text-slate-900'}`}>
                                                {insight.title}
                                            </h4>
                                            {!insight.is_read && (
                                                <span className="h-2 w-2 rounded-full bg-primary" />
                                            )}
                                        </div>
                                        <span className="text-xs text-slate-400 font-medium">
                                            {formatDate(insight.created_at)}
                                        </span>
                                    </div>
                                    <p className={`mt-1 text-sm ${insight.is_read ? 'text-slate-500' : 'text-slate-600'}`}>
                                        {insight.description}
                                    </p>
                                    
                                    <div className="mt-6 flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            {insight.is_actionable && insight.action_url && (
                                                <button 
                                                    onClick={() => router.visit(insight.action_url!)}
                                                    className="flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
                                                >
                                                    Take Action
                                                    <ArrowRight className="h-3 w-3" />
                                                </button>
                                            )}
                                            {!insight.is_read && (
                                                <button 
                                                    onClick={() => markAsRead(insight.id)}
                                                    className="flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-slate-600 transition-colors"
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    Mark as read
                                                </button>
                                            )}
                                        </div>
                                        <button 
                                            onClick={() => dismiss(insight.id)}
                                            className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                            title="Dismiss"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </AppLayout>
    );
}
