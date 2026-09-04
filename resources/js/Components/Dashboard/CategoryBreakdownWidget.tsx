import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

interface CategoryItem {
    category_id: number | string;
    category_name: string;
    total: number;
    category_color?: string;
}

interface Props {
    categoryBreakdown: CategoryItem[];
}

const DEFAULT_COLORS = ['#0f172a', '#475569', '#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0'];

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
        <div className="border-2 border-slate-900 bg-white p-6 space-y-4 h-full flex flex-col justify-between">
            <div className="pb-3 border-b border-slate-200">
                <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">OUTFLOW DISTRIBUTION</span>
                <h3 className="font-serif text-xl font-bold text-slate-900">Expense Category Breakdown</h3>
            </div>

            {/* Internal 2-Column Grid Layout */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center flex-1 my-auto">
                {/* Left Column: Donut Chart Centerpiece */}
                <div className="md:col-span-5 relative h-full min-h-[250px] w-full flex items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                        <RechartsPieChart>
                            <Pie
                                data={categoryBreakdown}
                                cx="50%"
                                cy="50%"
                                innerRadius={68}
                                outerRadius={96}
                                paddingAngle={3}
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
                                contentStyle={{
                                    backgroundColor: '#0f172a',
                                    border: 'none',
                                    color: '#ffffff',
                                    borderRadius: '0px',
                                    padding: '8px 12px',
                                    fontFamily: 'monospace',
                                }}
                                formatter={(value: any) => [formatCurrency(Number(value) || 0), 'Amount']}
                            />
                        </RechartsPieChart>
                    </ResponsiveContainer>

                    {/* Donut Center Label */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Total Outflow</span>
                        <span className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                            {formatCurrency(totalExpenseSum)}
                        </span>
                    </div>
                </div>

                {/* Right Column: Category List & Percentage Shares */}
                <div className="md:col-span-7 space-y-2">
                    {categoryBreakdown.slice(0, 5).map((item, idx) => {
                        const amount = Number(item.total) || 0;
                        const percent = totalExpenseSum > 0 ? Math.round((amount / totalExpenseSum) * 100) : 0;

                        return (
                            <div key={item.category_id || idx} className="flex items-center justify-between text-xs font-mono p-2 sm:p-2.5 border border-slate-200 bg-background">
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-slate-500 font-bold border border-slate-300 px-1.5 py-0.5 bg-white text-[10px] shrink-0">
                                        {percent}%
                                    </span>
                                    <span className="font-semibold text-slate-900 truncate">{item.category_name}</span>
                                </div>
                                <span className="font-bold text-slate-900 tabular-nums shrink-0 ml-2">
                                    {formatCurrency(amount)}
                                </span>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
