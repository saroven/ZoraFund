import { LucideIcon } from 'lucide-react';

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
    color = 'primary',
}: StatCardProps) {
    const colorClasses = {
        primary: 'bg-primary/10 text-primary',
        secondary: 'bg-secondary/10 text-secondary',
        danger: 'bg-danger/10 text-danger',
    };

    return (
        <div className="card p-6">
            <div className="flex items-center justify-between">
                <div>
                    <p className="text-sm font-medium text-slate-500">{title}</p>
                    <h3 className="mt-1 text-2xl font-bold text-slate-900">{value}</h3>
                </div>
                <div className={`rounded-xl p-3 ${colorClasses[color]}`}>
                    <Icon className="h-6 w-6" />
                </div>
            </div>
            {(trend || description) && (
                <div className="mt-4 flex items-center gap-2">
                    {trend && (
                        <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                                trend.isPositive ? 'bg-secondary/10 text-secondary' : 'bg-danger/10 text-danger'
                            }`}
                        >
                            {trend.isPositive ? '+' : '-'}{trend.value}%
                        </span>
                    )}
                    <span className="text-xs text-slate-500">
                        {trend ? trend.label : description}
                    </span>
                </div>
            )}
        </div>
    );
}
