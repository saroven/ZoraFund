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
import { TrendingUp, BarChart3, Calendar } from 'lucide-react';

interface Props {
    growthTrend: any[];
    monthlyTrend: any[];
}

export default function AnalyticsHub({ growthTrend, monthlyTrend }: Props) {
    const [activeTab, setActiveTab] = useState<'wealth' | 'cashflow'>('wealth');

    const formatCurrency = (val: number) => {
        if (Math.abs(val) >= 100000) {
            return `৳${(val / 100000).toFixed(1)}L`;
        } else if (Math.abs(val) >= 1000) {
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

    return (
        <section className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
            {/* Header controls & tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-6 border-b border-slate-100">
                <div>
                    <h3 className="text-base font-bold text-slate-900 tracking-tight">Financial Performance & Trends</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Historical wealth trajectory and monthly cashflow activity</p>
                </div>

                {/* View Switcher Tabs */}
                <div className="flex items-center gap-1 p-1 bg-slate-100/80 rounded-xl self-start sm:self-auto">
                    <button
                        onClick={() => setActiveTab('wealth')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            activeTab === 'wealth'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-500 hover:text-slate-900'
                        }`}
                    >
                        <TrendingUp className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Wealth Growth</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('cashflow')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                            activeTab === 'cashflow'
                                ? 'bg-white text-slate-900 shadow-xs'
                                : 'text-slate-500 hover:text-slate-900'
                        }`}
                    >
                        <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Cashflow Velocity</span>
                    </button>
                </div>
            </div>

            {/* Chart Container - linear interpolation for accurate data points */}
            <div className="h-[280px] sm:h-[320px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    {activeTab === 'wealth' ? (
                        <AreaChart data={growthTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorNetWorth" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.18} />
                                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis
                                dataKey="snapshot_date"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 11, fill: '#64748b' }}
                                tickFormatter={(str) => {
                                    if (!str) return '';
                                    const date = new Date(str);
                                    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                                }}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 11, fill: '#64748b' }}
                                tickFormatter={formatCurrency}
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
                            {/* Linear type to accurately reflect snapshot dates */}
                            <Area
                                type="linear"
                                dataKey="total_net_worth"
                                stroke="#4f46e5"
                                strokeWidth={2}
                                fillOpacity={1}
                                fill="url(#colorNetWorth)"
                                dot={{ r: 3, fill: '#4f46e5' }}
                                activeDot={{ r: 5, fill: '#4f46e5' }}
                            />
                        </AreaChart>
                    ) : (
                        <BarChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis
                                dataKey="month"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 11, fill: '#64748b' }}
                            />
                            <YAxis
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 11, fill: '#64748b' }}
                                tickFormatter={formatCurrency}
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
                            <Bar dataKey="income" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={28} />
                            <Bar dataKey="expense" fill="#e11d48" radius={[4, 4, 0, 0]} maxBarSize={28} />
                        </BarChart>
                    )}
                </ResponsiveContainer>
            </div>

            {/* Legend / Metrics Footer */}
            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between text-xs text-slate-500 gap-4">
                <div className="flex items-center gap-4">
                    {activeTab === 'wealth' ? (
                        <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-indigo-600 inline-block" />
                            <span className="font-medium text-slate-700">Snapshot Net Worth</span>
                        </div>
                    ) : (
                        <>
                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600 inline-block" />
                                <span className="font-medium text-slate-700">Monthly Income</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="h-2.5 w-2.5 rounded-full bg-rose-600 inline-block" />
                                <span className="font-medium text-slate-700">Monthly Expenses</span>
                            </div>
                        </>
                    )}
                </div>
                <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>6 Month History</span>
                </div>
            </div>
        </section>
    );
}
