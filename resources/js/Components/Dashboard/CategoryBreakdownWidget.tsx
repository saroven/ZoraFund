import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Layers } from 'lucide-react';

interface CategoryItem {
    category_id: number | string;
    category_name: string;
    total: number;
    category_color?: string;
}

interface Props {
    categoryBreakdown: CategoryItem[];
}

const DEFAULT_COLORS = ['#4f46e5', '#059669', '#d97706', '#e11d48', '#8b5cf6', '#06b6d4'];

export default function CategoryBreakdownWidget({ categoryBreakdown }: Props) {
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val);
    };

    const totalExpenseSum = categoryBreakdown.reduce((sum, item) => sum + (Number(item.total) || 0), 0);

    return (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                        <Layers className="h-4 w-4" />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-slate-900 tracking-tight">Expense Statistic</h3>
                        <p className="text-xs text-slate-500">Category spending distribution</p>
                    </div>
                </div>
            </div>

            {/* Donut Chart Centerpiece */}
            <div className="relative h-[180px] w-full flex items-center justify-center my-2">
                <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                        <Pie
                            data={categoryBreakdown}
                            cx="50%"
                            cy="50%"
                            innerRadius={55}
                            outerRadius={75}
                            paddingAngle={4}
                            dataKey="total"
                        >
                            {categoryBreakdown.map((entry, index) => (
                                <Cell
                                    key={`cell-${index}`}
                                    fill={entry.category_color || DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
                                    stroke="none"
                                />
                            ))}
                        </Pie>
                        <Tooltip
                            formatter={(value: any) => [formatCurrency(Number(value) || 0), 'Amount']}
                        />
                    </RechartsPieChart>
                </ResponsiveContainer>

                {/* Donut Center Label */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                    <span className="text-[10px] font-semibold text-slate-400 uppercase">Total Expense</span>
                    <span className="text-sm font-extrabold text-slate-900 tabular-nums font-sans">
                        {formatCurrency(totalExpenseSum)}
                    </span>
                </div>
            </div>

            {/* Category List & Percentage Shares */}
            <div className="space-y-3 pt-2">
                {categoryBreakdown.slice(0, 4).map((item, idx) => {
                    const amount = Number(item.total) || 0;
                    const percent = totalExpenseSum > 0 ? Math.round((amount / totalExpenseSum) * 100) : 0;
                    const color = item.category_color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

                    return (
                        <div key={item.category_id || idx} className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                                <span
                                    className="px-1.5 py-0.5 rounded-md text-[10px] font-bold text-white shrink-0"
                                    style={{ backgroundColor: color }}
                                >
                                    {percent}%
                                </span>
                                <span className="font-semibold text-slate-700">{item.category_name}</span>
                            </div>
                            <span className="font-bold text-slate-900 tabular-nums font-sans">
                                {formatCurrency(amount)}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
