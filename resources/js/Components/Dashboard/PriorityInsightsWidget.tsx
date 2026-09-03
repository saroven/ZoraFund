import { Link } from '@inertiajs/react';
import { AlertCircle, AlertTriangle, Info, ArrowUpRight } from 'lucide-react';

interface InsightItem {
    id: number | string;
    title: string;
    description: string;
    severity: 'critical' | 'warning' | 'info' | string;
    is_actionable?: boolean;
    action_url?: string;
}

interface Props {
    unreadInsights: InsightItem[];
}

export default function PriorityInsightsWidget({ unreadInsights }: Props) {
    if (!unreadInsights || unreadInsights.length === 0) {
        return null;
    }

    const getInsightStyle = (severity: string) => {
        switch (severity) {
            case 'critical':
                return {
                    container: 'bg-rose-50/80 border-rose-200 text-rose-900 shadow-2xs',
                    icon: <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />,
                    badge: 'bg-rose-600 text-white font-bold',
                    link: 'text-rose-700 hover:text-rose-900 font-bold',
                };
            case 'warning':
                return {
                    container: 'bg-amber-50/60 border-amber-200/80 text-amber-900',
                    icon: <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />,
                    badge: 'bg-amber-100 text-amber-800 font-semibold',
                    link: 'text-amber-700 hover:text-amber-900 font-bold',
                };
            default:
                return {
                    container: 'bg-white border-slate-200/80 text-slate-900 shadow-2xs',
                    icon: <Info className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />,
                    badge: 'bg-indigo-50 text-indigo-700 font-medium',
                    link: 'text-indigo-600 hover:text-indigo-800 font-bold',
                };
        }
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Priority Intelligence
                </h3>
                <Link
                    href={route('insights.index')}
                    className="text-xs font-bold text-indigo-600 hover:underline"
                >
                    View All ({unreadInsights.length})
                </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {unreadInsights.slice(0, 2).map((item) => {
                    const style = getInsightStyle(item.severity);
                    return (
                        <div
                            key={item.id}
                            className={`p-4 rounded-2xl border ${style.container} flex items-start gap-3 transition-all`}
                        >
                            {style.icon}
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                    <h4 className="text-xs font-bold truncate">{item.title}</h4>
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-md capitalize ${style.badge}`}>
                                        {item.severity}
                                    </span>
                                </div>
                                <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">{item.description}</p>
                                <div className="mt-2">
                                    <Link
                                        href={item.is_actionable && item.action_url ? item.action_url : route('insights.index')}
                                        className={`text-[11px] inline-flex items-center gap-0.5 ${style.link}`}
                                    >
                                        <span>{item.is_actionable ? 'Take Action' : 'Details'}</span>
                                        <ArrowUpRight className="h-3 w-3" />
                                    </Link>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
