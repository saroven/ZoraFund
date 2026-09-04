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

    return (
        <div className="space-y-3 font-sans">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500">
                    PRIORITY FINANCIAL INTELLIGENCE
                </span>
                <Link
                    href={route('insights.index')}
                    className="text-xs font-mono font-bold text-slate-900 hover:underline"
                >
                    View All ({unreadInsights.length})
                </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {unreadInsights.slice(0, 2).map((item) => {
                    const severityTone =
                        item.severity === 'critical'
                            ? 'border-rose-400 bg-rose-50 text-rose-900'
                            : item.severity === 'warning'
                              ? 'border-amber-400 bg-amber-50 text-amber-900'
                              : 'border-slate-300 bg-slate-100 text-slate-700';
                    const SeverityIcon =
                        item.severity === 'critical' ? AlertCircle : item.severity === 'warning' ? AlertTriangle : Info;
                    return (
                        <div
                            key={item.id}
                            className="p-4 border-2 border-slate-900 bg-white space-y-2"
                        >
                            <div className="flex items-center justify-between gap-2">
                                <h4 className="font-serif font-bold text-slate-900 text-sm truncate flex items-center gap-1.5">
                                    <SeverityIcon className="h-3.5 w-3.5 shrink-0 text-slate-700" />
                                    {item.title}
                                </h4>
                                <span className={`text-[10px] font-mono font-bold border px-2 py-0.5 uppercase shrink-0 ${severityTone}`}>
                                    {item.severity}
                                </span>
                            </div>
                            <p className="text-xs text-slate-600 font-sans line-clamp-2 leading-relaxed">{item.description}</p>
                            <div className="pt-2 font-mono text-xs">
                                <Link
                                    href={item.is_actionable && item.action_url ? item.action_url : route('insights.index')}
                                    className="font-bold text-slate-900 hover:underline inline-flex items-center gap-1"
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
