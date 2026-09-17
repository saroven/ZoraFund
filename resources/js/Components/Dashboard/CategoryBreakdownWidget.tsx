import { memo, useMemo } from 'react';
import { PieChart as RechartsPieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Link } from '@inertiajs/react';
import { ArrowRight } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { WidgetBadge, WidgetRow } from '@/Components/Dashboard/WidgetParts';
import type { CategoryBreakdownItem } from '@/types/dashboard';

interface Props {
    categoryBreakdown?: CategoryBreakdownItem[];
}

interface MergedSlice {
    key: string;
    name: string;
    total: number;
    color: string;
}

const DEFAULT_COLORS = ['#0f172a', '#059669', '#d97706', '#e11d48', '#475569', '#94a3b8'];

// Backend default for rows without a resolvable category.
const FALLBACK_GRAY = '#6b7280';

const displayName = (item: CategoryBreakdownItem): string => item.category_name?.trim() || 'Uncategorized';

function CategoryBreakdownWidget({ categoryBreakdown = [] }: Props) {
    const { format } = useCurrency();
    // Defensive aggregation: rows that resolve to the same display name
    // (e.g. several category_ids whose category is missing/deleted and all
    // render as "Uncategorized") are merged into one slice. Without this the
    // widget shows N identical gray rows.
    // Colors are assigned deterministically: a row keeps its category color
    // only when it is real (not the backend gray fallback) and not already
    // used by an earlier slice — otherwise it takes the categorical palette.
    // This guarantees distinguishable slices/bars in every data shape.
    const slices: MergedSlice[] = useMemo(() => {
        const totals = new Map<string, { name: string; total: number; color: string | null; order: number }>();

        categoryBreakdown.forEach((item, i) => {
            const name = displayName(item);
            const key = item.category_id ? `${item.category_id}|${name}` : `__uncategorized|${name}`;
            const existing = totals.get(key);
            if (existing) {
                existing.total += Number(item.total) || 0;
            } else {
                totals.set(key, {
                    name,
                    total: Number(item.total) || 0,
                    color: item.category_color || null,
                    order: i,
                });
            }
        });

        // Merge same-name buckets that only differ by dead ids (all-gray orphans).
        const byName = new Map<string, { total: number; color: string | null; order: number }>();
        totals.forEach((bucket) => {
            const isOrphan = !bucket.color || bucket.color.toLowerCase() === FALLBACK_GRAY;
            const mergeKey = isOrphan ? `orphan|${bucket.name}` : `kept|${bucket.name}|${bucket.color}`;
            const existing = byName.get(mergeKey);
            if (existing) {
                existing.total += bucket.total;
            } else {
                byName.set(mergeKey, { total: bucket.total, color: bucket.color, order: bucket.order });
            }
        });

        const sorted = [...byName.entries()]
            .map(([key, b]) => ({ key, name: key.split('|')[1] ?? b, ...b }))
            .map((row) => ({ key: row.key, name: typeof row.name === 'string' ? row.name : 'Uncategorized', total: row.total, color: row.color, order: row.order }))
            .sort((a, b) => b.total - a.total || a.order - b.order);

        const used = new Set<string>();
        return sorted.map((row, index) => {
            const raw = (row.color || '').toLowerCase();
            const keep = raw && raw !== FALLBACK_GRAY && !used.has(raw) ? row.color as string : null;
            const color = keep || DEFAULT_COLORS[index % DEFAULT_COLORS.length];
            used.add(color.toLowerCase());
            return { key: row.key, name: row.name, total: row.total, color };
        });
    }, [categoryBreakdown]);

    const totalExpenseSum = useMemo(() => slices.reduce((sum, s) => sum + s.total, 0), [slices]);
    const topSlices = useMemo(() => slices.slice(0, 5), [slices]);
    const overflowCount = useMemo(() => Math.max(0, slices.length - topSlices.length), [slices.length, topSlices.length]);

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
                                    data={slices}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={68}
                                    outerRadius={96}
                                    paddingAngle={3}
                                    dataKey="total"
                                    nameKey="name"
                                >
                                    {slices.map((slice) => (
                                        <Cell
                                            key={`cell-${slice.key}`}
                                            fill={slice.color}
                                            stroke="none"
                                        />
                                    ))}
                                </Pie>
                                <Tooltip content={<BreakdownTooltip total={totalExpenseSum} />} />
                            </RechartsPieChart>
                        </ResponsiveContainer>

                        {/* Donut Center Label */}
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">Total Outflow</span>
                            <span className="text-sm font-mono font-bold text-slate-900 tabular-nums">
                                {format(totalExpenseSum)}
                            </span>
                        </div>
                    </div>

                    {/* Right Column: Ranked Category List with Slice Mapping */}
                    <div className="md:col-span-7 space-y-2">
                        {topSlices.map((slice) => {
                            const percent = totalExpenseSum > 0 ? Math.round((slice.total / totalExpenseSum) * 100) : 0;

                            return (
                                <WidgetRow
                                    key={slice.key}
                                    swatch={slice.color}
                                    label={slice.name}
                                    meta="Share of outflow"
                                    value={format(slice.total)}
                                    badge={<WidgetBadge>{percent}%</WidgetBadge>}
                                    bar={{ pct: percent, colorStyle: slice.color }}
                                    barLabel={`${slice.name} share of outflow`}
                                />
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

/* Design-system tooltip: white card, swatch + name + amount + share.
   (Replaces the illegible default dark box that clipped at chart edges.) */
function BreakdownTooltip({ active, payload, total }: any) {
    const { format } = useCurrency();
    if (!active || !payload?.length) return null;
    const slice = payload[0]?.payload as MergedSlice | undefined;
    if (!slice) return null;
    const percent = total > 0 ? Math.round((slice.total / total) * 100) : 0;

    return (
        <div className="bg-white border-2 border-slate-900 px-3 py-2 shadow-xl font-mono">
            <p className="text-[10px] font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 inline-block border border-slate-900/20" style={{ backgroundColor: slice.color }} />
                <span className="max-w-[180px] truncate">{slice.name}</span>
            </p>
            <p className="text-xs font-bold text-slate-900 tabular-nums mt-1">
                {format(slice.total)} <span className="text-slate-500 font-normal">({percent}%)</span>
            </p>
        </div>
    );
}

export default memo(CategoryBreakdownWidget);
