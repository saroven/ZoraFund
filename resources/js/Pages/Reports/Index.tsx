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
import { Download, TrendingUp, BarChart3, Layers } from 'lucide-react';
import { useState } from 'react';

interface Props {
    categoryBreakdown: any[];
    monthlyTrend: any[];
    growthTrend: any[];
    filters: any;
}

const COLORS = ['#0f172a', '#475569', '#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0'];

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
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">AUDITED ANALYTICS</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Intelligence & Reports</h2>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 font-mono text-xs w-full sm:w-auto">
                        {/* Timeframe Filter Buttons */}
                        <div className="grid grid-cols-3 sm:flex sm:items-center border border-slate-900 w-full sm:w-auto text-center">
                            {['3m', '6m', '1y'].map((tf) => (
                                <button
                                    key={tf}
                                    onClick={() => handleTimeframeChange(tf)}
                                    className={`px-3 py-2 uppercase font-bold text-center text-[10px] sm:text-xs transition-colors cursor-pointer ${
                                        timeframe === tf ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                    }`}
                                >
                                    {tf === '3m' ? '3 Mos' : tf === '6m' ? '6 Mos' : '1 Year'}
                                </button>
                            ))}
                        </div>

                        <button
                            onClick={() => window.location.href = route('transactions.export')}
                            className="px-4 py-2 bg-slate-900 text-white uppercase font-bold hover:bg-slate-800 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
                        >
                            <Download className="h-4 w-4" />
                            <span>Export Report</span>
                        </button>
                    </div>
                </div>

                {/* Wealth Growth Trajectory */}
                <div className="border-2 border-slate-900 bg-white p-5 sm:p-8 space-y-4 sm:space-y-6 min-w-0">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                        <div>
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">HISTORICAL NET POSITION</span>
                            <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">Wealth Growth Trajectory</h3>
                        </div>
                    </div>

                    {/* Chart Container */}
                    <div className="h-[280px] sm:h-[360px] w-full min-w-0 pt-2 sm:pt-4">
                        <ResponsiveContainer width="100%" height="100%">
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
                                        fontFamily: 'monospace'
                                    }}
                                    itemStyle={{ color: '#ffffff', fontSize: '12px' }}
                                    labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px' }}
                                    formatter={(value: any) => [formatFullCurrency(Number(value) || 0), 'Net Worth']}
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
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Grid: Cashflow Velocity + Expense Category Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 min-w-0">
                    {/* Monthly Cashflow Bar Chart */}
                    <div className="lg:col-span-7 border-2 border-slate-900 bg-white p-5 sm:p-8 space-y-4 sm:space-y-6 min-w-0">
                        <div className="pb-4 border-b border-slate-200">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">COMPARATIVE VELOCITY</span>
                            <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">Monthly Cashflow Stream</h3>
                        </div>

                        <div className="h-[260px] sm:h-[320px] w-full min-w-0 pt-2 sm:pt-4">
                            <ResponsiveContainer width="100%" height="100%">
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
                                            fontFamily: 'monospace'
                                        }}
                                        itemStyle={{ fontSize: '12px' }}
                                        labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px' }}
                                        formatter={(value: any, name: any) => [
                                            formatFullCurrency(Number(value) || 0),
                                            name === 'income' ? 'Income' : 'Expense'
                                        ]}
                                    />
                                    <Bar dataKey="income" fill="#0f172a" maxBarSize={28} name="Income" />
                                    <Bar dataKey="expense" fill="#94a3b8" maxBarSize={28} name="Expense" />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Expense Categories Distribution */}
                    <div className="lg:col-span-5 border-2 border-slate-900 bg-white p-5 sm:p-8 space-y-4 sm:space-y-6 flex flex-col justify-between min-w-0">
                        <div>
                            <div className="pb-4 border-b border-slate-200">
                                <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">ALLOCATION</span>
                                <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">Category Distribution</h3>
                            </div>

                            <div className="h-[180px] sm:h-[200px] w-full min-w-0 flex items-center justify-center my-3 sm:my-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={categoryBreakdown} cx="50%" cy="50%" innerRadius={45} outerRadius={65} paddingAngle={3} dataKey="total">
                                            {categoryBreakdown.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.category_color || COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(val: any) => [formatFullCurrency(Number(val) || 0), 'Total']} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="space-y-2 pt-3 border-t border-slate-200 font-mono text-xs">
                            {categoryBreakdown.slice(0, 5).map((cat, idx) => (
                                <div key={cat.category_id || idx} className="flex items-center justify-between p-2 border border-slate-200 bg-[#FBFBFA]">
                                    <span className="font-semibold text-slate-900 truncate mr-2">{cat.category_name}</span>
                                    <span className="font-bold text-slate-900 tabular-nums shrink-0">{formatFullCurrency(cat.total)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
