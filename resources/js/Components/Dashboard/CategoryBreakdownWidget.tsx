import { PieChart, Layers } from 'lucide-react';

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
            <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                    <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                        <Layers className="h-4 w-4" />
                    </div>
                    <div>
                        <h3 className="text-base font-bold text-slate-900 tracking-tight">Expense Categories</h3>
                        <p className="text-xs text-slate-500">{formatCurrency(totalExpenseSum)} total outflow</p>
                    </div>
                </div>
            </div>

            <div className="space-y-4">
                {categoryBreakdown.slice(0, 5).map((item, idx) => {
                    const amount = Number(item.total) || 0;
                    const percent = totalExpenseSum > 0 ? Math.round((amount / totalExpenseSum) * 100) : 0;
                    const color = item.category_color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];

                    return (
                        <div key={item.category_id || idx} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                                <div className="flex items-center gap-2">
                                    <span
                                        className="h-2.5 w-2.5 rounded-full shrink-0"
                                        style={{ backgroundColor: color }}
                                    />
                                    <span className="font-semibold text-slate-700">{item.category_name}</span>
                                </div>
                                <div className="flex items-center gap-2 font-sans tabular-nums">
                                    <span className="text-slate-500 text-[11px]">{percent}%</span>
                                    <span className="font-bold text-slate-900">{formatCurrency(amount)}</span>
                                </div>
                            </div>

                            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                        width: `${percent}%`,
                                        backgroundColor: color,
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
