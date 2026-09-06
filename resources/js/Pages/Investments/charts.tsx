import {
    Cell,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
} from 'recharts';
import { formatCurrency } from '@/lib/formatters';

const DONUT_COLORS = ['#0f172a', '#334155', '#065f46', '#d97706', '#94a3b8'];

export function AllocationDonut({ data }: { data: { name: string; value: number }[] }) {
    const rows = data.filter((d) => d.value > 0);
    if (rows.length === 0) {
        return <p className="text-xs font-mono text-slate-500 py-6 text-center">No allocation to chart yet.</p>;
    }
    return (
        <div className="w-full" role="img" aria-label="Allocation by market chart">
            <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                        <Pie data={rows} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} strokeWidth={2} stroke="#ffffff">
                            {rows.map((_, i) => (
                                <Cell key={i} fill={DONUT_COLORS[i % DONUT_COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip formatter={(value: any, name: any) => [formatCurrency(Number(value) || 0), name]} />
                    </PieChart>
                </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 font-mono text-[11px]">
                {rows.map((r, i) => (
                    <span key={r.name} className="inline-flex items-center gap-1.5 text-slate-900 font-bold">
                        <span className="h-2.5 w-2.5 inline-block" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
                        {r.name} · {formatCurrency(r.value)}
                    </span>
                ))}
            </div>
        </div>
    );
}
