import { LucideIcon } from 'lucide-react';
import { MotionScaleTap } from '@/Components/Motion/MotionPrimitives';

interface StatCardProps {
    title: string;
    value: string | number;
    description?: string;
    icon: LucideIcon;
    trend?: {
        value: number;
        label: string;
        isPositive: boolean;
    };
    color?: 'primary' | 'secondary' | 'danger';
}

export default function StatCard({
    title,
    value,
    description,
    icon: Icon,
    trend,
}: StatCardProps) {
    return (
        <MotionScaleTap>
            <div className="border border-slate-200 rounded-xl bg-white p-6 space-y-4 font-sans shadow-xs hover:border-slate-300 transition-colors">
                <div className="flex items-center justify-between">
                    <div>
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider block">{title}</span>
                        <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">{value}</p>
                    </div>
                    <div className="h-10 w-10 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-slate-900">
                        <Icon className="h-5 w-5" />
                    </div>
                </div>
                {(trend || description) && (
                    <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs font-mono">
                        {trend && (
                            <span className={`font-bold uppercase px-2 py-0.5 rounded border ${
                                trend.isPositive ? 'border-emerald-800/30 bg-emerald-50 text-emerald-900' : 'border-rose-300 bg-rose-50 text-rose-900'
                            }`}>
                                {trend.isPositive ? '+' : '-'}{trend.value}%
                            </span>
                        )}
                        <span className="text-slate-500 text-[11px]">
                            {trend ? trend.label : description}
                        </span>
                    </div>
                )}
            </div>
        </MotionScaleTap>
    );
}
