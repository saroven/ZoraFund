import { memo, useCallback, useState } from 'react';
import {
    AreaChart,
    Area,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';
import { TrendingUp, BarChart3 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { MotionTabPill, MOTION_EASE } from '@/Components/Motion/MotionPrimitives';
import { MotionSegmentedControl } from '@/Components/Motion/MotionSegmentedControl';
import { useCurrency } from '@/hooks/useCurrency';
import type { GrowthTrendPoint, MonthlyTrendPoint } from '@/types/dashboard';

interface Props {
    growthTrend?: GrowthTrendPoint[];
    monthlyTrend?: MonthlyTrendPoint[];
}

function AnalyticsHub({ growthTrend = [], monthlyTrend = [] }: Props) {
    const { format, formatCompact } = useCurrency();
    const [activeTab, setActiveTab] = useState<'cashflow' | 'wealth'>('cashflow');
    const [range, setRange] = useState<'3m' | '6m' | '1y'>('6m');

    const sliceLimit = range === '3m' ? 3 : range === '6m' ? 6 : 12;
    const slicedMonthlyTrend = monthlyTrend.slice(-sliceLimit);
    const slicedGrowthTrend = growthTrend.slice(-sliceLimit * 30);

    const formatAxisCurrency = useCallback((val: number) => {
        if (val === 0) return '0';
        return formatCompact(val);
    }, [formatCompact]);

    const formatDateLabel = useCallback((str: string) => {
        if (!str) return '';
        try {
            const d = new Date(str);
            if (isNaN(d.getTime())) return str;
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        } catch (e) {
            return str;
        }
    }, []);

    const periodCount = activeTab === 'cashflow' ? slicedMonthlyTrend.length : slicedGrowthTrend.length;
    const isEmpty = activeTab === 'cashflow' ? slicedMonthlyTrend.length === 0 : slicedGrowthTrend.length === 0;

    return (
        <section className="border border-slate-200 rounded-xl bg-white p-5 sm:p-8 space-y-4 sm:space-y-6 shadow-xs min-w-0">
            {/* Header controls & timeframe dropdown */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                    <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider block">Trends</span>
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">Cashflow & Wealth Trajectory</h3>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                    <MotionSegmentedControl
                        layoutId="analytics-range-pill"
                        size="sm"
                        value={range}
                        onChange={setRange}
                        options={[
                            { key: '3m', label: '3M' },
                            { key: '6m', label: '6M' },
                            { key: '1y', label: '1Y' },
                        ]}
                    />
                    {/* View Switcher Tabs */}
                    <div className="grid grid-cols-2 sm:flex sm:items-center border border-slate-200 rounded-lg p-0.5 bg-slate-50 w-full sm:w-auto text-center">
                        <button
                            type="button"
                            onClick={() => setActiveTab('cashflow')}
                            aria-pressed={activeTab === 'cashflow'}
                            className={`relative px-3 sm:px-4 py-2 text-[10px] sm:text-xs font-mono font-bold uppercase transition-colors cursor-pointer flex items-center justify-center gap-1.5 rounded-md ${
                                activeTab === 'cashflow'
                                    ? 'text-white'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            {activeTab === 'cashflow' && <MotionTabPill layoutId="analytics-tab-pill" className="absolute inset-0 bg-slate-900 rounded-md" />}
                            <BarChart3 className="h-3.5 w-3.5 relative z-10" />
                            <span className="relative z-10">Cashflow</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('wealth')}
                            aria-pressed={activeTab === 'wealth'}
                            className={`relative px-3 sm:px-4 py-2 text-[10px] sm:text-xs font-mono font-bold uppercase transition-colors cursor-pointer flex items-center justify-center gap-1.5 rounded-md ${
                                activeTab === 'wealth'
                                    ? 'text-white'
                                    : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                            {activeTab === 'wealth' && <MotionTabPill layoutId="analytics-tab-pill" className="absolute inset-0 bg-slate-900 rounded-md" />}
                            <TrendingUp className="h-3.5 w-3.5 relative z-10" />
                            <span className="relative z-10">Trajectory</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Chart Container */}
            <AnimatePresence mode="wait">
            <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: MOTION_EASE }}
                role="img"
                aria-label={activeTab === 'cashflow' ? 'Monthly cashflow bar chart comparing income and expenses' : 'Net worth trajectory area chart'}
                className="h-[260px] sm:h-[350px] w-full min-w-0 pt-2 sm:pt-4"
            >
                {isEmpty ? (
                    <div className="h-full w-full flex flex-col items-center justify-center text-center px-4 rounded-lg border border-dashed border-slate-200 bg-slate-50/50">
                        <p className="text-sm font-semibold text-slate-700">
                            {activeTab === 'cashflow'
                                ? 'No cashflow data available for this period.'
                                : 'No net worth trajectory data available for this period.'}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            {activeTab === 'cashflow'
                                ? 'Record income or expenses to see your monthly cashflow trends.'
                                : 'Net worth snapshots will appear here as your balance history grows.'}
                        </p>
                    </div>
                ) : (
                <ResponsiveContainer width="100%" height="100%">
                    {activeTab === 'cashflow' ? (
                        <BarChart data={slicedMonthlyTrend} margin={{ top: 15, right: 15, left: 10, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <XAxis
                                dataKey="month"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 10, fill: '#475569', fontFamily: 'monospace' }}
                                dy={8}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 10, fill: '#475569', fontFamily: 'monospace' }}
                                tickFormatter={formatAxisCurrency}
                                domain={[0, (dataMax: number) => Math.ceil((Number(dataMax) || 50000) * 1.15)]}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#0f172a',
                                    border: 'none',
                                    color: '#ffffff',
                                    borderRadius: '10px',
                                    padding: '12px',
                                }}
                                itemStyle={{ fontSize: '12px', fontFamily: 'monospace' }}
                                labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px', fontFamily: 'monospace' }}
                                formatter={(value: any, name: any) => [
                                    format(Number(value) || 0),
                                    name === 'income' ? 'Income' : 'Expense'
                                ]}
                            />
                            <Bar dataKey="income" fill="#0f172a" radius={[4, 4, 0, 0]} maxBarSize={28} name="Income" />
                            <Bar dataKey="expense" fill="#94a3b8" radius={[4, 4, 0, 0]} maxBarSize={28} name="Expense" />
                        </BarChart>
                    ) : (
                        <AreaChart data={slicedGrowthTrend} margin={{ top: 20, right: 20, left: 10, bottom: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <XAxis
                                dataKey="snapshot_date"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 10, fill: '#475569', fontFamily: 'monospace' }}
                                tickFormatter={formatDateLabel}
                                minTickGap={35}
                                dy={8}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 10, fill: '#475569', fontFamily: 'monospace' }}
                                tickFormatter={formatAxisCurrency}
                                domain={['dataMin - 10000', (dataMax: number) => Math.ceil((Number(dataMax) || 100000) * 1.15)]}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#0f172a',
                                    border: 'none',
                                    color: '#ffffff',
                                    borderRadius: '10px',
                                    padding: '12px',
                                }}
                                itemStyle={{ color: '#ffffff', fontSize: '12px', fontFamily: 'monospace' }}
                                labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px', fontFamily: 'monospace' }}
                                formatter={(value: any) => [format(Number(value) || 0), 'Net Worth']}
                                labelFormatter={(label) => label ? new Date(label).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''}
                            />
                            <Area
                                type="linear"
                                dataKey="total_net_worth"
                                stroke="#0f172a"
                                strokeWidth={2.5}
                                fill="#0f172a"
                                fillOpacity={0.08}
                                dot={false}
                                activeDot={{ r: 5, fill: '#0f172a' }}
                            />
                        </AreaChart>
                    )}
                </ResponsiveContainer>
                )}
            </motion.div>
            </AnimatePresence>

            {/* Legend Footer */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs font-mono text-slate-600 gap-4">
                {activeTab === 'cashflow' ? (
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                            <span className="h-3 w-3 bg-slate-900 inline-block" />
                            <span className="font-bold text-slate-900">INFLOW / INCOME</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="h-3 w-3 bg-slate-400 inline-block" />
                            <span className="font-bold text-slate-700">OUTFLOW / EXPENSE</span>
                        </div>
                    </div>
                ) : (
                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                            <span className="h-3 w-3 bg-slate-900 inline-block" />
                            <span className="font-bold text-slate-900">TOTAL NET WORTH</span>
                        </div>
                    </div>
                )}
                <span className="uppercase">
                    Audited Dataset · Last {periodCount} {periodCount === 1 ? 'Period' : 'Periods'}
                </span>
            </div>
        </section>
    );
}

export default memo(AnalyticsHub);
