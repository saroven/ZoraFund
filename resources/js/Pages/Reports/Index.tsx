import AppLayout from '@/Layouts/AppLayout';
import { Head, router, usePage } from '@inertiajs/react';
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
import { Download, TrendingUp, BarChart3, Layers, FileText, Printer, CreditCard, Target } from 'lucide-react';
import { useState } from 'react';
import { formatCurrency } from '@/lib/formatters';

interface Props {
    categoryBreakdown: any[];
    monthlyTrend: any[];
    growthTrend: any[];
    filters: any;
    reportExportsEnabled?: boolean;
}

const COLORS = ['#0f172a', '#475569', '#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0'];

export default function Index({ categoryBreakdown = [], monthlyTrend = [], growthTrend = [], filters = {}, reportExportsEnabled }: Props) {
    const pageProps = usePage().props as any;
    const exportsEnabled = reportExportsEnabled ?? pageProps.reportExportsEnabled ?? true;
    const [timeframe, setTimeframe] = useState<string>(filters?.timeframe || '6m');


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
        // timeframe is the single source of truth; don't carry stale date_from/date_to
        router.get(route('reports.index'), { timeframe: tf }, { preserveState: true, replace: true });
    };

    return (
        <AppLayout header="Intelligence & Reports">
            <Head title="Intelligence & Reports" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">AUDITED ANALYTICS</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Intelligence & Reports</h2>
                    </div>

                    <div className="flex items-center gap-3 font-mono text-xs w-full sm:w-auto">
                        <div className="grid grid-cols-4 sm:flex sm:items-center border border-slate-900 w-full sm:w-auto text-center">
                            {['1m', '3m', '6m', '1y'].map((tf) => (
                                <button
                                    key={tf}
                                    onClick={() => handleTimeframeChange(tf)}
                                    aria-pressed={timeframe === tf}
                                    className={`px-3 py-2 uppercase font-bold text-center text-[10px] sm:text-xs transition-colors cursor-pointer ${
                                        timeframe === tf ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                                    }`}
                                >
                                    {tf === '1m' ? '1 Mo' : tf === '3m' ? '3 Mos' : tf === '6m' ? '6 Mos' : '1 Year'}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {!exportsEnabled && (
                    <div className="p-4 bg-amber-50 border-2 border-slate-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-mono">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-amber-200 text-amber-900 font-bold uppercase tracking-wider text-[10px]">
                                FEATURE LOCKED
                            </span>
                            <span className="text-slate-800 font-bold">
                                PDF Tax Certificates and CSV Statement Exports are available on Pro and Premium plans.
                            </span>
                        </div>
                        <span className="text-slate-600 text-[11px] italic">
                            Upgrade to Pro for unlimited official statement exports.
                        </span>
                    </div>
                )}

                {/* Audited Documents & Export Hub */}
                <div className="border-2 border-slate-900 bg-background p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider block">OFFICIAL AUDITED STATEMENTS & EXPORT CENTER</span>
                        <span className="text-[10px] font-mono text-slate-900 font-bold uppercase border border-slate-900 bg-white px-2 py-0.5">Browser Print / Save PDF / CSV</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 font-mono text-xs">
                        <div className="border border-slate-900 bg-white p-3.5 space-y-2 flex flex-col justify-between">
                            <div className="flex items-center justify-between">
                                <Printer className="h-4 w-4 text-slate-900" />
                                <span className="text-[9px] uppercase font-bold text-slate-500">AUDITED STATEMENT</span>
                            </div>
                            <div>
                                <strong className="block font-serif text-sm font-bold">Financial Position</strong>
                                <span className="text-[11px] text-slate-500 block">Audited Balance Sheet</span>
                            </div>
                            <div className="flex items-center gap-1.5 pt-1 text-[10px]">
                                <a
                                    href={route('reports.print.statement')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-1 bg-slate-900 text-white hover:bg-slate-700 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Printer className="h-3 w-3" />
                                    <span>Print</span>
                                </a>
                                <a
                                    href={`${route('reports.print.statement')}?export=csv`}
                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-900 hover:text-white border border-slate-300 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Download className="h-3 w-3" />
                                    <span>CSV</span>
                                </a>
                            </div>
                        </div>

                        <div className="border border-slate-900 bg-white p-3.5 space-y-2 flex flex-col justify-between">
                            <div className="flex items-center justify-between">
                                <FileText className="h-4 w-4 text-slate-900" />
                                <span className="text-[9px] uppercase font-bold text-slate-500">TAX CERTIFICATE</span>
                            </div>
                            <div>
                                <strong className="block font-serif text-sm font-bold">Income Tax Valuation</strong>
                                <span className="text-[11px] text-slate-500 block">Official Tax Statement</span>
                            </div>
                            <div className="flex items-center gap-1.5 pt-1 text-[10px]">
                                <a
                                    href={route('reports.print.tax-certificate')}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-1 bg-slate-900 text-white hover:bg-slate-700 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Printer className="h-3 w-3" />
                                    <span>Print</span>
                                </a>
                                <a
                                    href={`${route('reports.print.tax-certificate')}?export=csv`}
                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-900 hover:text-white border border-slate-300 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Download className="h-3 w-3" />
                                    <span>CSV</span>
                                </a>
                            </div>
                        </div>

                        <div className="border border-slate-900 bg-white p-3.5 space-y-2 flex flex-col justify-between">
                            <div className="flex items-center justify-between">
                                <BarChart3 className="h-4 w-4 text-slate-900" />
                                <span className="text-[9px] uppercase font-bold text-slate-500">BUDGET VARIANCE</span>
                            </div>
                            <div>
                                <strong className="block font-serif text-sm font-bold">Budget Performance</strong>
                                <span className="text-[11px] text-slate-500 block">Target vs Actual Spending</span>
                            </div>
                            <div className="flex items-center gap-1.5 pt-1 text-[10px]">
                                <a
                                    href={`${route('reports.export.budget-performance')}?export=print`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-1 bg-slate-900 text-white hover:bg-slate-700 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Printer className="h-3 w-3" />
                                    <span>Print</span>
                                </a>
                                <a
                                    href={route('reports.export.budget-performance')}
                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-900 hover:text-white border border-slate-300 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Download className="h-3 w-3" />
                                    <span>CSV</span>
                                </a>
                            </div>
                        </div>

                        <div className="border border-slate-900 bg-white p-3.5 space-y-2 flex flex-col justify-between">
                            <div className="flex items-center justify-between">
                                <Target className="h-4 w-4 text-slate-900" />
                                <span className="text-[9px] uppercase font-bold text-slate-500">GOALS TRAJECTORY</span>
                            </div>
                            <div>
                                <strong className="block font-serif text-sm font-bold">Wealth & Savings Goals</strong>
                                <span className="text-[11px] text-slate-500 block">Target & Progress Audit</span>
                            </div>
                            <div className="flex items-center gap-1.5 pt-1 text-[10px]">
                                <a
                                    href={`${route('reports.export.goals-progress')}?export=print`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-1 bg-slate-900 text-white hover:bg-slate-700 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Printer className="h-3 w-3" />
                                    <span>Print</span>
                                </a>
                                <a
                                    href={route('reports.export.goals-progress')}
                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-900 hover:text-white border border-slate-300 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Download className="h-3 w-3" />
                                    <span>CSV</span>
                                </a>
                            </div>
                        </div>

                        <div className="border border-slate-900 bg-white p-3.5 space-y-2 flex flex-col justify-between">
                            <div className="flex items-center justify-between">
                                <CreditCard className="h-4 w-4 text-slate-900" />
                                <span className="text-[9px] uppercase font-bold text-slate-500">LIABILITIES</span>
                            </div>
                            <div>
                                <strong className="block font-serif text-sm font-bold">Liabilities & Debts</strong>
                                <span className="text-[11px] text-slate-500 block">Loan & APR Audit Statement</span>
                            </div>
                            <div className="flex items-center gap-1.5 pt-1 text-[10px]">
                                <a
                                    href={`${route('reports.export.debts')}?export=print`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-1 bg-slate-900 text-white hover:bg-slate-700 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Printer className="h-3 w-3" />
                                    <span>Print</span>
                                </a>
                                <a
                                    href={route('reports.export.debts')}
                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-900 hover:text-white border border-slate-300 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Download className="h-3 w-3" />
                                    <span>CSV</span>
                                </a>
                            </div>
                        </div>

                        <div className="border border-slate-900 bg-white p-3.5 space-y-2 flex flex-col justify-between">
                            <div className="flex items-center justify-between">
                                <Download className="h-4 w-4 text-slate-900" />
                                <span className="text-[9px] uppercase font-bold text-slate-500">FULL LEDGER</span>
                            </div>
                            <div>
                                <strong className="block font-serif text-sm font-bold">Full Ledger Export</strong>
                                <span className="text-[11px] text-slate-500 block">All Transaction Activity</span>
                            </div>
                            <div className="flex items-center gap-1.5 pt-1 text-[10px]">
                                <a
                                    href={`${route('reports.export.transactions')}?export=print`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="px-2 py-1 bg-slate-900 text-white hover:bg-slate-700 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Printer className="h-3 w-3" />
                                    <span>Print</span>
                                </a>
                                <a
                                    href={route('reports.export.transactions')}
                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-900 hover:text-white border border-slate-300 font-bold transition-colors inline-flex items-center gap-1"
                                >
                                    <Download className="h-3 w-3" />
                                    <span>CSV</span>
                                </a>
                            </div>
                        </div>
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
                    <div className="h-[280px] sm:h-[360px] w-full min-w-0 pt-2 sm:pt-4" role="img" aria-label="Wealth growth trajectory chart">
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

                        <div className="h-[260px] sm:h-[320px] w-full min-w-0 pt-2 sm:pt-4" role="img" aria-label="Monthly cashflow stream bar chart">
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
                                            formatCurrency(Number(value) || 0),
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

                            <div className="h-[180px] sm:h-[200px] w-full min-w-0 flex items-center justify-center my-3 sm:my-4" role="img" aria-label="Category distribution pie chart">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={categoryBreakdown} cx="50%" cy="50%" innerRadius={45} outerRadius={65} paddingAngle={3} dataKey="total">
                                            {categoryBreakdown.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.category_color || COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(val: any) => [formatCurrency(Number(val) || 0), 'Total']} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="space-y-2 pt-3 border-t border-slate-200 font-mono text-xs">
                            {categoryBreakdown.slice(0, 5).map((cat, idx) => (
                                <div key={cat.category_id || idx} className="flex items-center justify-between p-2 border border-slate-200 bg-background">
                                    <span className="font-semibold text-slate-900 truncate mr-2">{cat.category_name}</span>
                                    <span className="font-bold text-slate-900 tabular-nums shrink-0">{formatCurrency(cat.total)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
