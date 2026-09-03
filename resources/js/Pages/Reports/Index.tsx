import AppLayout from '@/Layouts/AppLayout';
import { Head, router } from '@inertiajs/react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    AreaChart,
    Area,
    PieChart,
    Pie,
    Cell
} from 'recharts';
import { Calendar, Download, TrendingUp, BarChart3, Layers, Filter } from 'lucide-react';
import { useState } from 'react';

interface Props {
    categoryBreakdown: any[];
    monthlyTrend: any[];
    growthTrend: any[];
    filters: any;
}

const COLORS = ['#4f46e5', '#059669', '#d97706', '#e11d48', '#8b5cf6', '#06b6d4', '#ec4899', '#64748b'];

export default function Index({ categoryBreakdown = [], monthlyTrend = [], growthTrend = [], filters = {} }: Props) {
    const [timeframe, setTimeframe] = useState<string>(filters?.timeframe || '6m');

    const formatFullCurrency = (value: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(value);
    };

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

    const formatDateLabel = (dateStr: string) => {
        if (!dateStr) return '';
        try {
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return dateStr;
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        } catch (e) {
            return dateStr;
        }
    };

    const handleTimeframeChange = (tf: string) => {
        setTimeframe(tf);
        router.get(route('reports.index'), { ...filters, timeframe: tf }, { preserveState: true });
    };

    return (
        <AppLayout header="Financial Analytics & Reports">
            <Head title="Reports & Analytics" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Financial Intelligence Reports</h2>
                        <p className="text-xs text-slate-500 mt-0.5">Comprehensive analytics of your income, expenses, and net worth growth</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        {/* Timeframe Filter Buttons */}
                        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl text-xs font-semibold shadow-xs">
                            <button
                                onClick={() => handleTimeframeChange('3m')}
                                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                                    timeframe === '3m' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                3 Months
                            </button>
                            <button
                                onClick={() => handleTimeframeChange('6m')}
                                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                                    timeframe === '6m' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                6 Months
                            </button>
                            <button
                                onClick={() => handleTimeframeChange('1y')}
                                className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                                    timeframe === '1y' ? 'bg-slate-900 text-white font-bold' : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                1 Year
                            </button>
                        </div>

                        <button
                            onClick={() => window.location.href = route('transactions.export')}
                            className="px-4 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors inline-flex items-center gap-2 cursor-pointer shadow-xs"
                        >
                            <Download className="h-4 w-4" />
                            <span>Export Report</span>
                        </button>
                    </div>
                </div>

                {/* Wealth Growth Trajectory */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs overflow-hidden">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                                <TrendingUp className="h-4 w-4" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-slate-900 tracking-tight">Wealth Growth Trajectory</h3>
                                <p className="text-xs text-slate-500">Historical net position progression over time</p>
                            </div>
                        </div>
                    </div>

                    {/* Chart Container */}
                    <div className="h-[360px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={growthTrend} margin={{ top: 35, right: 35, left: 20, bottom: 25 }}>
                                <defs>
                                    <linearGradient id="colorReportNetWorth" x1="0" y1="0" x2="0" y2="1">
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
                                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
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
                                    fill="url(#colorReportNetWorth)"
                                    dot={false}
                                    activeDot={{ r: 6, fill: '#4f46e5' }}
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Grid: Cashflow Velocity + Expense Category Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    {/* Monthly Cashflow Bar Chart */}
                    <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs overflow-hidden">
                        <div className="flex items-center gap-2 mb-6">
                            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                                <BarChart3 className="h-4 w-4" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-slate-900 tracking-tight">Monthly Cashflow Breakdown</h3>
                                <p className="text-xs text-slate-500">Income vs. Expense comparison by month</p>
                            </div>
                        </div>

                        <div className="h-[320px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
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
                                    <Bar dataKey="income" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={28} name="Income" />
                                    <Bar dataKey="expense" fill="#e11d48" radius={[4, 4, 0, 0]} maxBarSize={28} name="Expense" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Expense Categories Distribution */}
                    <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
                        <div>
                            <div className="flex items-center gap-2 mb-4">
                                <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                                    <Layers className="h-4 w-4" />
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-slate-900 tracking-tight">Category Distribution</h3>
                                    <p className="text-xs text-slate-500">Outflow by category</p>
                                </div>
                            </div>

                            <div className="h-[200px] w-full flex items-center justify-center my-2">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={categoryBreakdown} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={4} dataKey="total">
                                            {categoryBreakdown.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.category_color || COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(val: any) => [formatFullCurrency(Number(val) || 0), 'Total']} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="space-y-2.5 pt-4 border-t border-slate-100">
                            {categoryBreakdown.slice(0, 5).map((cat, idx) => (
                                <div key={cat.category_id || idx} className="flex items-center justify-between text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.category_color || COLORS[idx % COLORS.length] }} />
                                        <span className="font-semibold text-slate-700">{cat.category_name}</span>
                                    </div>
                                    <span className="font-bold text-slate-900 tabular-nums font-sans">{formatFullCurrency(cat.total)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
