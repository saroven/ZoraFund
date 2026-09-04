import { useState } from 'react';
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
import { TrendingUp, BarChart3, ChevronDown } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';

interface Props {
    growthTrend: any[];
    monthlyTrend: any[];
}

export default function AnalyticsHub({ growthTrend, monthlyTrend }: Props) {
    const [activeTab, setActiveTab] = useState<'cashflow' | 'wealth'>('cashflow');
    const [timeframe, setTimeframe] = useState('This Year');

    const formatAxisCurrency = (val: number) => {
        if (val === 0) return '0';
        if (Math.abs(val) >= 100000) {
            const lakhs = val / 100000;
            return `৳${lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(1)}L`;
        }
        if (Math.abs(val) >= 1000) {
            return `৳${(val / 1000).toFixed(0)}k`;
        }
        return `৳${val}`;
    };

    const formatDateLabel = (str: string) => {
        if (!str) return '';
        try {
            const d = new Date(str);
            if (isNaN(d.getTime())) return str;
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        } catch (e) {
            return str;
        }
    };

    return (
        <section className="border-2 border-slate-900 bg-white p-5 sm:p-8 space-y-4 sm:space-y-6 min-w-0">
            {/* Header controls & timeframe dropdown */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                    <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">ANALYTICAL METRICS</span>
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">Cashflow & Wealth Trajectory</h3>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
                    {/* View Switcher Tabs */}
                    <div className="grid grid-cols-2 sm:flex sm:items-center border border-slate-900 w-full sm:w-auto text-center">
                        <button
                            type="button"
                            onClick={() => setActiveTab('cashflow')}
                            aria-pressed={activeTab === 'cashflow'}
                            className={`px-3 sm:px-4 py-2 text-[10px] sm:text-xs font-mono font-bold uppercase transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                                activeTab === 'cashflow'
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-white text-slate-900 hover:bg-slate-50'
                            }`}
                        >
                            <BarChart3 className="h-3.5 w-3.5" />
                            <span>Cashflow</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('wealth')}
                            aria-pressed={activeTab === 'wealth'}
                            className={`px-3 sm:px-4 py-2 text-[10px] sm:text-xs font-mono font-bold uppercase transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                                activeTab === 'wealth'
                                    ? 'bg-slate-900 text-white'
                                    : 'bg-white text-slate-900 hover:bg-slate-50'
                            }`}
                        >
                            <TrendingUp className="h-3.5 w-3.5" />
                            <span>Trajectory</span>
                        </button>
                    </div>

                    {/* Timeframe Select */}
                    <div className="relative w-full sm:w-auto">
                        <select
                            value={timeframe}
                            onChange={(e) => setTimeframe(e.target.value)}
                            aria-label="Select analytics timeframe"
                            className="w-full sm:w-auto appearance-none bg-background border border-slate-300 px-3 py-2 pr-8 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-slate-900 cursor-pointer"
                        >
                            <option value="This Year">This Year</option>
                            <option value="Last 6 Months">Last 6 Months</option>
                            <option value="This Month">This Month</option>
                        </select>
                        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
                    </div>
                </div>
            </div>

            {/* Chart Container */}
            <div
                role="img"
                aria-label={activeTab === 'cashflow' ? 'Monthly cashflow bar chart comparing income and expenses' : 'Net worth trajectory area chart'}
                className="h-[260px] sm:h-[350px] w-full min-w-0 pt-2 sm:pt-4"
            >
                <ResponsiveContainer width="100%" height="100%">
                    {activeTab === 'cashflow' ? (
                        <BarChart data={monthlyTrend} margin={{ top: 15, right: 15, left: 10, bottom: 10 }}>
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
                                    borderRadius: '0px',
                                    padding: '12px',
                                }}
                                itemStyle={{ fontSize: '12px', fontFamily: 'monospace' }}
                                labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px', fontFamily: 'monospace' }}
                                formatter={(value: any, name: any) => [
                                    formatCurrency(Number(value) || 0),
                                    name === 'income' ? 'Income' : 'Expense'
                                ]}
                            />
                            <Bar dataKey="income" fill="#0f172a" maxBarSize={28} name="Income" />
                            <Bar dataKey="expense" fill="#94a3b8" maxBarSize={28} name="Expense" />
                        </BarChart>
                    ) : (
                        <AreaChart data={growthTrend} margin={{ top: 20, right: 20, left: 10, bottom: 10 }}>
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
                                    borderRadius: '0px',
                                    padding: '12px',
                                }}
                                itemStyle={{ color: '#ffffff', fontSize: '12px', fontFamily: 'monospace' }}
                                labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px', fontFamily: 'monospace' }}
                                formatter={(value: any) => [formatCurrency(Number(value) || 0), 'Net Worth']}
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
            </div>

            {/* Legend Footer */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between text-xs font-mono text-slate-500 gap-4">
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
                <span className="uppercase">Audited Dataset ({timeframe})</span>
            </div>
        </section>
    );
}
