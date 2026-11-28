import { memo } from 'react';
import { Link } from '@inertiajs/react';
import { AlertCircle, AlertTriangle, Info, ArrowUpRight } from 'lucide-react';
import type { DashboardInsight } from '@/types/dashboard';

interface Props {
    unreadInsights?: DashboardInsight[];
}

function PriorityInsightsWidget({ unreadInsights = [] }: Props) {
    if (!unreadInsights || unreadInsights.length === 0) {
        return null;
    }

    return (
        <div className="space-y-3 font-sans">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Priority Insights
                </span>
                <Link
                    href={route('insights.index')}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900"
                >
                    View All ({unreadInsights.length})
                </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {unreadInsights.slice(0, 2).map((item) => {
                    const severityTone =
                        item.severity === 'critical'
                            ? 'border-rose-200 bg-rose-50 text-rose-700'
                            : item.severity === 'warning'
                              ? 'border-amber-200 bg-amber-50 text-amber-700'
                              : 'border-slate-200 bg-slate-100 text-slate-700';
                    const SeverityIcon =
                        item.severity === 'critical' ? AlertCircle : item.severity === 'warning' ? AlertTriangle : Info;
                    return (
                        <div
                            key={item.id}
                            className="p-4 rounded-xl border border-slate-200 shadow-xs bg-white space-y-2"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <h4 className="font-serif font-bold text-slate-900 text-sm truncate flex items-center gap-1.5">
                                    <SeverityIcon className="h-3.5 w-3.5 shrink-0 text-slate-700" />
                                    {item.title}
                                </h4>
                                <span className={`text-[10px] font-semibold rounded-full border px-2 py-0.5 uppercase shrink-0 ${severityTone}`}>
                                    {item.severity}
                                </span>
                            </div>
                            <p className="text-xs text-slate-600 font-sans line-clamp-2 leading-relaxed">{item.description}</p>
                            <div className="pt-2 text-xs">
                                <Link
                                    href={item.is_actionable && item.action_url ? item.action_url : route('insights.index')}
                                    className="font-semibold text-slate-900 hover:underline inline-flex items-center gap-1"
                                >
                                    <span>{item.is_actionable ? 'Take Action' : 'View Details'}</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                </Link>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default memo(PriorityInsightsWidget);
