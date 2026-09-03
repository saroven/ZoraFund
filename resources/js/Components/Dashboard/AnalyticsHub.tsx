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

    const formatFullCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val);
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
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs overflow-hidden">
            {/* Header controls & timeframe dropdown */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                    <div>
                        <h3 className="text-base font-bold text-slate-900 tracking-tight">Cashflow & Wealth Growth</h3>
                        <p className="text-xs font-semibold text-slate-500 mt-0.5">
                            Total Balance: <span className="text-slate-900 font-bold tabular-nums font-sans">৳562,231</span>
                        </p>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    {/* View Switcher Tabs */}
                    <div className="flex items-center gap-1 p-1 bg-slate-100/80 rounded-xl">
                        <button
                            onClick={() => setActiveTab('cashflow')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                activeTab === 'cashflow'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Cashflow</span>
                        </button>

                        <button
                            onClick={() => setActiveTab('wealth')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                                activeTab === 'wealth'
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
                            <span>Wealth Growth</span>
                        </button>
                    </div>

                    {/* Timeframe Dropdown */}
                    <div className="relative">
                        <select
                            value={timeframe}
                            onChange={(e) => setTimeframe(e.target.value)}
                            className="appearance-none bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-1.5 pr-8 text-xs font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
                        >
                            <option value="This Year">This Year</option>
                            <option value="Last 6 Months">Last 6 Months</option>
                            <option value="This Month">This Month</option>
                        </select>
                        <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                    </div>
                </div>
            </div>

            {/* Chart Container */}
            <div className="h-[320px] sm:h-[350px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    {activeTab === 'cashflow' ? (
                        <BarChart data={monthlyTrend} margin={{ top: 25, right: 25, left: 20, bottom: 25 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis
                                dataKey="month"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 11, fill: '#64748b' }}
                                dy={10}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 11, fill: '#64748b' }}
                                tickFormatter={formatAxisCurrency}
                                domain={[0, (dataMax: number) => Math.ceil((Number(dataMax) || 50000) * 1.15)]}
                                dx={-5}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#0f172a',
                                    borderRadius: '12px',
                                    border: 'none',
                                    color: '#ffffff',
                                }}
                                itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                                labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px' }}
                                formatter={(value: any, name: any) => [
                                    formatFullCurrency(Number(value) || 0),
                                    name === 'income' ? 'Income' : 'Expense'
                                ]}
                            />
                            <Bar dataKey="income" fill="#0f172a" radius={[4, 4, 0, 0]} maxBarSize={28} name="Income" />
                            <Bar dataKey="expense" fill="#bef264" radius={[4, 4, 0, 0]} maxBarSize={28} name="Expense" />
                        </BarChart>
                    ) : (
                        <AreaChart data={growthTrend} margin={{ top: 35, right: 35, left: 20, bottom: 25 }}>
                            <defs>
                                <linearGradient id="colorNetWorth" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis
                                dataKey="snapshot_date"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 11, fill: '#64748b' }}
                                tickFormatter={formatDateLabel}
                                minTickGap={45}
                                dy={10}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 11, fill: '#64748b' }}
                                tickFormatter={formatAxisCurrency}
                                domain={['dataMin - 10000', (dataMax: number) => Math.ceil((Number(dataMax) || 100000) * 1.15)]}
                                dx={-5}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: '#0f172a',
                                    borderRadius: '12px',
                                    border: 'none',
                                    color: '#ffffff',
                                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                                }}
                                itemStyle={{ color: '#ffffff', fontSize: '12px', fontWeight: 'bold' }}
                                labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px' }}
                                formatter={(value: any) => [formatFullCurrency(Number(value) || 0), 'Net Worth']}
                                labelFormatter={(label) => label ? new Date(label).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : ''}
                            />
                            <Area
                                type="linear"
                                dataKey="total_net_worth"
                                stroke="#4f46e5"
                                strokeWidth={2.5}
                                fillOpacity={1}
                                fill="url(#colorNetWorth)"
                                dot={false}
                                activeDot={{ r: 6, fill: '#4f46e5' }}
                            />
                        </AreaChart>
                    )}
                </ResponsiveContainer>
            </div>

            {/* Legend Footer */}
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-4">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-xs bg-slate-900 inline-block" />
                        <span className="font-semibold text-slate-700">Income</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-xs bg-lime-400 inline-block" />
                        <span className="font-semibold text-slate-700">Expense</span>
                    </div>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">Timeframe: {timeframe}</span>
            </div>
        </section>
    );
}
