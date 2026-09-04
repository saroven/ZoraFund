import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';

interface CategoryItem {
    category_id: number | string;
    category_name: string;
    total: number;
    category_color?: string;
}

interface Props {
    categoryBreakdown: CategoryItem[];
}

const DEFAULT_COLORS = ['#0f172a', '#059669', '#d97706', '#e11d48', '#475569', '#94a3b8'];

export default function CategoryBreakdownWidget({ categoryBreakdown }: Props) {

    const totalExpenseSum = categoryBreakdown.reduce((sum, item) => sum + (Number(item.total) || 0), 0);
    const topCategories = categoryBreakdown.slice(0, 5);
    const overflowCount = Math.max(0, categoryBreakdown.length - topCategories.length);

    const colorFor = (entry: CategoryItem, index: number) =>
        entry.category_color || DEFAULT_COLORS[index % DEFAULT_COLORS.length];

    return (
        <div className="border-2 border-slate-900 bg-white p-6 space-y-4 h-full flex flex-col justify-between">
            <div className="pb-3 border-b border-slate-200 flex items-center justify-between gap-2">
                <div>
                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">OUTFLOW DISTRIBUTION</span>
                    <h3 className="font-serif text-xl font-bold text-slate-900">Expense Category Breakdown</h3>
                </div>
                <Link
                    href={route('budgets.index')}
                    className="text-xs font-mono font-bold text-slate-900 uppercase hover:underline flex items-center gap-1 shrink-0"
                >
                    View All <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>

            {totalExpenseSum <= 0 ? (
                <div className="py-10 text-center space-y-2 border border-dashed border-slate-300 bg-background">
                    <p className="font-serif text-lg font-bold text-slate-900">No categorized outflow yet</p>
                    <p className="text-xs font-mono text-slate-500">Record an expense to see the breakdown.</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center flex-1 my-auto">
                    {/* Left Column: Donut Chart Centerpiece */}
                    <div role="img" aria-label="Expense category breakdown donut chart" className="md:col-span-5 relative h-full min-h-[250px] w-full flex items-center justify-center">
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
                                            fill={colorFor(entry, index)}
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

                    {/* Right Column: Ranked Category List with Slice Mapping */}
                    <div className="md:col-span-7 space-y-2">
                        {topCategories.map((item, idx) => {
                            const amount = Number(item.total) || 0;
                            const percent = totalExpenseSum > 0 ? Math.round((amount / totalExpenseSum) * 100) : 0;

                            return (
                                <div key={item.category_id || idx} className="border border-slate-200 bg-background p-2.5 space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                                        <div className="flex items-center gap-2 min-w-0">
                                            <span
                                                className="h-3 w-3 shrink-0 border border-slate-900/20"
                                                style={{ backgroundColor: colorFor(item, idx) }}
                                                aria-hidden="true"
                                            />
                                            <span className="font-bold text-slate-900 truncate">{item.category_name}</span>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0 ml-2">
                                            <span className="font-bold text-slate-900 tabular-nums">{formatCurrency(amount)}</span>
                                            <span className="text-slate-500 font-bold border border-slate-300 px-1.5 py-0.5 bg-white text-[10px] tabular-nums">
                                                {percent}%
                                            </span>
                                        </div>
                                    </div>
                                    <div
                                        className="w-full bg-slate-100 h-1.5 border border-slate-200"
                                        role="progressbar"
                                        aria-valuenow={percent}
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-label={`${item.category_name} share of outflow`}
                                    >
                                        <div
                                            className="h-full transition-all duration-300"
                                            style={{ width: `${percent}%`, backgroundColor: colorFor(item, idx) }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                        {overflowCount > 0 && (
                            <Link
                                href={route('budgets.index')}
                                className="block text-center text-[11px] font-mono font-bold text-slate-500 hover:text-slate-900 uppercase tracking-wider border border-dashed border-slate-300 py-2 transition-colors"
                            >
                                +{overflowCount} more {overflowCount === 1 ? 'category' : 'categories'}
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
