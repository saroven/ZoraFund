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
import { useCurrency } from '@/hooks/useCurrency';

interface Props {
    categoryBreakdown: any[];
    monthlyTrend: any[];
    growthTrend: any[];
    filters: any;
    reportExportsEnabled?: boolean;
}

const COLORS = ['#0f172a', '#475569', '#64748b', '#94a3b8', '#cbd5e1', '#e2e8f0'];

export default function Index({ categoryBreakdown = [], monthlyTrend = [], growthTrend = [], filters = {}, reportExportsEnabled }: Props) {
    const { format, formatCompact } = useCurrency();
    const pageProps = usePage().props as any;
    const exportsEnabled = reportExportsEnabled ?? pageProps.reportExportsEnabled ?? true;
    const [timeframe, setTimeframe] = useState<string>(filters?.timeframe || '6m');


    const formatAxisCurrency = (val: number) => {
        if (val === 0) return '0';
        return formatCompact(val);
    };

    const parseLocalDate = (dateStr: string): Date | null => {
        if (!dateStr) return null;
        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
        const d = match
            ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
            : new Date(dateStr);
        return isNaN(d.getTime()) ? null : d;
    };

    const formatDateLabel = (dateStr: string) => {
        if (!dateStr) return '';
        const d = parseLocalDate(dateStr);
        if (!d) return dateStr;
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    };

    const exportCards = [
        {
            icon: Printer,
            badge: 'STATEMENT',
            title: 'Financial Position',
            subtitle: 'Audited Balance Sheet',
            printHref: route('reports.print.statement'),
            csvHref: `${route('reports.print.statement')}?export=csv`,
        },
        {
            icon: FileText,
            badge: 'TAX CERTIFICATE',
            title: 'Income Tax Valuation',
            subtitle: 'Official Tax Statement',
            printHref: route('reports.print.tax-certificate'),
            csvHref: `${route('reports.print.tax-certificate')}?export=csv`,
        },
        {
            icon: BarChart3,
            badge: 'BUDGET VARIANCE',
            title: 'Budget Performance',
            subtitle: 'Target vs Actual Spending',
            printHref: `${route('reports.export.budget-performance')}?export=print`,
            csvHref: route('reports.export.budget-performance'),
        },
        {
            icon: Target,
            badge: 'GOALS TRAJECTORY',
            title: 'Wealth & Savings Goals',
            subtitle: 'Target & Progress Audit',
            printHref: `${route('reports.export.goals-progress')}?export=print`,
            csvHref: route('reports.export.goals-progress'),
        },
        {
            icon: CreditCard,
            badge: 'LIABILITIES',
            title: 'Liabilities & Debts',
            subtitle: 'Loan & APR Audit Statement',
            printHref: `${route('reports.export.debts')}?export=print`,
            csvHref: route('reports.export.debts'),
        },
        {
            icon: Download,
            badge: 'FULL LEDGER',
            title: 'Full Ledger Export',
            subtitle: 'All Transaction Activity',
            printHref: `${route('reports.export.transactions')}?export=print`,
            csvHref: route('reports.export.transactions'),
        },
    ];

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
                        <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">Analytics & Statements</span>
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
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 font-semibold uppercase tracking-wider text-[10px]">
                                Feature Locked
                            </span>
                            <span className="text-slate-800 font-medium">
                                PDF Tax Certificates and CSV Statement Exports are available on Pro and Premium plans.
                            </span>
                        </div>
                        <span className="text-slate-600 text-[11px]">
                            Upgrade to Pro for unlimited statement exports.
                        </span>
                    </div>
                )}

                {/* Documents & Export Hub */}
                <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Statements & Export Center</span>
                        <span className="text-[11px] font-medium text-slate-700 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5">Browser Print / Save PDF / CSV</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                        {exportCards.map((card) => {
                            const Icon = card.icon;
                            return (
                                <div key={card.badge} className="border border-slate-900 bg-white p-3.5 space-y-2 flex flex-col justify-between">
                                    <div className="flex items-center justify-between">
                                        <Icon className="h-4 w-4 text-slate-900" />
                                        <span className="text-[9px] uppercase font-bold text-slate-500">{card.badge}</span>
                                    </div>
                                    <div>
                                        <strong className="block font-serif text-sm font-bold">{card.title}</strong>
                                        <span className="text-[11px] text-slate-500 block">{card.subtitle}</span>
                                    </div>
                                    <div className="flex items-center gap-1.5 pt-1 text-[10px]">
                                        {exportsEnabled ? (
                                            <>
                                                <a
                                                    href={card.printHref}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="px-2 py-1 bg-slate-900 text-white hover:bg-slate-700 font-bold transition-colors inline-flex items-center gap-1"
                                                >
                                                    <Printer className="h-3 w-3" />
                                                    <span>Print</span>
                                                </a>
                                                <a
                                                    href={card.csvHref}
                                                    className="px-2 py-1 bg-slate-100 hover:bg-slate-900 hover:text-white border border-slate-300 font-bold transition-colors inline-flex items-center gap-1"
                                                >
                                                    <Download className="h-3 w-3" />
                                                    <span>CSV</span>
                                                </a>
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    disabled
                                                    aria-disabled="true"
                                                    className="px-2 py-1 bg-slate-900 text-white font-bold inline-flex items-center gap-1 opacity-50 cursor-not-allowed pointer-events-none"
                                                >
                                                    <Printer className="h-3 w-3" />
                                                    <span>Print</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled
                                                    aria-disabled="true"
                                                    className="px-2 py-1 bg-slate-100 border border-slate-300 font-bold inline-flex items-center gap-1 opacity-50 cursor-not-allowed pointer-events-none"
                                                >
                                                    <Download className="h-3 w-3" />
                                                    <span>CSV</span>
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Wealth Growth Trajectory */}
                <div className="rounded-xl border border-slate-200 shadow-xs bg-white p-5 sm:p-8 space-y-4 sm:space-y-6 min-w-0">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                        <div>
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">HISTORICAL NET POSITION</span>
                            <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">Wealth Growth Trajectory</h3>
                        </div>
                    </div>

                    {/* Chart Container */}
                    <div className="h-[280px] sm:h-[360px] w-full min-w-0 pt-2 sm:pt-4" role="img" aria-label="Wealth growth trajectory chart">
                        {growthTrend.length === 0 ? (
                            <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs font-mono text-slate-500 text-center px-4">
                                No historical net worth snapshots available for this timeframe.
                            </div>
                        ) : (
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
                                    formatter={(value: any) => [format(Number(value) || 0), 'Net Worth']}
                                    labelFormatter={(label) => {
                                        const d = label ? parseLocalDate(String(label)) : null;
                                        return d ? d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : '';
                                    }}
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
                        )}
                    </div>
                </div>

                {/* Grid: Cashflow Velocity + Expense Category Breakdown */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 min-w-0">
                    {/* Monthly Cashflow Bar Chart */}
                    <div className="lg:col-span-7 rounded-xl border border-slate-200 shadow-xs bg-white p-5 sm:p-8 space-y-4 sm:space-y-6 min-w-0">
                        <div className="pb-4 border-b border-slate-200">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">COMPARATIVE VELOCITY</span>
                            <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">Monthly Cashflow Stream</h3>
                        </div>

                        <div className="h-[260px] sm:h-[320px] w-full min-w-0 pt-2 sm:pt-4" role="img" aria-label="Monthly cashflow stream bar chart">
                            {monthlyTrend.length === 0 ? (
                                <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs font-mono text-slate-500 text-center px-4">
                                    No monthly cashflow data available for this timeframe.
                                </div>
                            ) : (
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
                                            format(Number(value) || 0),
                                            name === 'income' ? 'Income' : 'Expense'
                                        ]}
                                    />
                                    <Bar dataKey="income" fill="#0f172a" maxBarSize={28} name="Income" />
                                    <Bar dataKey="expense" fill="#94a3b8" maxBarSize={28} name="Expense" />
                                </BarChart>
                            </ResponsiveContainer>
                            )}
                        </div>
                    </div>

                    {/* Expense Categories Distribution */}
                    <div className="lg:col-span-5 rounded-xl border border-slate-200 shadow-xs bg-white p-5 sm:p-8 space-y-4 sm:space-y-6 flex flex-col justify-between min-w-0">
                        <div>
                            <div className="pb-4 border-b border-slate-200">
                                <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">ALLOCATION</span>
                                <h3 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">Category Distribution</h3>
                            </div>

                            <div className="h-[180px] sm:h-[200px] w-full min-w-0 flex items-center justify-center my-3 sm:my-4" role="img" aria-label="Category distribution pie chart">
                                {categoryBreakdown.length === 0 ? (
                                    <div className="h-full w-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg text-xs font-mono text-slate-500 text-center px-4">
                                        No expense category data available for this timeframe.
                                    </div>
                                ) : (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={categoryBreakdown} cx="50%" cy="50%" innerRadius={45} outerRadius={65} paddingAngle={3} dataKey="total">
                                            {categoryBreakdown.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.category_color || COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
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
                                            formatter={(val: any) => [format(Number(val) || 0), 'Total']}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                                )}
                            </div>
                        </div>

                        <div className="space-y-2 pt-3 border-t border-slate-200 font-mono text-xs">
                            {categoryBreakdown.slice(0, 5).map((cat, idx) => (
                                <div key={cat.category_id || idx} className="flex items-center justify-between p-2 border border-slate-200 bg-background">
                                    <span className="font-semibold text-slate-900 truncate mr-2">{cat.category_name}</span>
                                    <span className="font-bold text-slate-900 tabular-nums shrink-0">{format(cat.total)}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
