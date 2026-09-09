import { useState } from 'react';
import { WidgetShell, WidgetEmpty } from '@/Components/Dashboard/WidgetParts';
import {
    ComposedChart,
    Bar,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine,
    Cell,
} from 'recharts';
import { AlertTriangle } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';

interface ForecastSeries {
    month: string;
    income: number;
    expense: number;
    net: number;
    projected_balance: number | null;
    is_projected: boolean;
}

interface ForecastSummary {
    avg_monthly_income: number;
    avg_monthly_expense: number;
    recurring_income: number;
    recurring_expense: number;
    current_net_worth: number;
    projected_net_worth: number;
    deficit_warning: string | null;
}

interface Props {
    forecast: {
        series: ForecastSeries[];
        summary: ForecastSummary;
    };
}

const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function formatFullMonth(val: string) {
    if (!val) return '';
    const [y, m] = val.split('-');
    const idx = parseInt(m, 10) - 1;
    if (!y || Number.isNaN(idx) || idx < 0 || idx > 11) return val;
    return `${MONTHS_FULL[idx]} ${y}`;
}

function CashflowTooltip({ active, payload, label }: any) {
    if (!active || !payload?.length) return null;
    const income = payload.find((p: any) => p.dataKey === 'income');
    const expense = payload.find((p: any) => p.dataKey === 'expense');
    const net = payload.find((p: any) => p.dataKey === 'net');

    return (
        <div className="bg-slate-900 border-none p-3 min-w-[160px]">
            <p className="text-[11px] font-mono text-slate-400 mb-2">{label ? formatFullMonth(label) : ''}</p>
            {income && (
                <div className="flex items-center justify-between gap-4 text-[12px] font-mono py-0.5">
                    <span className="text-slate-300 flex items-center gap-1.5">
                        <span className="h-2 w-2 bg-slate-900 border border-slate-600 inline-block" />
                        Income
                    </span>
                    <span className="text-white font-bold tabular-nums">{formatCurrency(Number(income.value) || 0)}</span>
                </div>
            )}
            {expense && (
                <div className="flex items-center justify-between gap-4 text-[12px] font-mono py-0.5">
                    <span className="text-slate-300 flex items-center gap-1.5">
                        <span className="h-2 w-2 bg-slate-400 inline-block" />
                        Expense
                    </span>
                    <span className="text-white font-bold tabular-nums">{formatCurrency(Number(expense.value) || 0)}</span>
                </div>
            )}
            {net && (
                <div className="flex items-center justify-between gap-4 text-[12px] font-mono py-0.5 mt-1 pt-1 border-t border-slate-700">
                    <span className="text-slate-300">Net</span>
                    <span className={`font-bold tabular-nums ${(Number(net.value) || 0) >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {(Number(net.value) || 0) >= 0 ? '+' : ''}{formatCurrency(Number(net.value) || 0)}
                    </span>
                </div>
            )}
        </div>
    );
}

export default function CashflowForecastWidget({ forecast }: Props) {
    const series = forecast?.series ?? [];
    const summary = forecast?.summary;
    const [activeView, setActiveView] = useState<'cashflow' | 'net'>('cashflow');

    // Hooks above must run unconditionally; bail out before any math on empty data.
    if (series.length === 0 || !summary) {
        return (
            <WidgetShell eyebrow="Forward Projection" title="Cashflow Forecast">
                <WidgetEmpty
                    message="Not enough history yet to project cashflow."
                    actionLabel="View Recurring"
                    actionHref={route('recurring.index')}
                />
            </WidgetShell>
        );
    }

    const firstProjectedIdx = series.findIndex((s) => s.is_projected);
    const firstProjectedMonth = firstProjectedIdx >= 0 ? series[firstProjectedIdx]?.month : null;

    const netChange = summary.projected_net_worth - summary.current_net_worth;
    const netChangePct = summary.current_net_worth !== 0
        ? ((netChange / Math.abs(summary.current_net_worth)) * 100)
        : 0;

    const formatAxisCurrency = (val: number) => {
        if (val === 0) return '0';
        if (Math.abs(val) >= 100000) {
            const lakhs = val / 100000;
            return `${lakhs % 1 === 0 ? lakhs.toFixed(0) : lakhs.toFixed(1)}L`;
        }
        if (Math.abs(val) >= 1000) {
            return `${(val / 1000).toFixed(0)}k`;
        }
        return `${val}`;
    };

    const formatMonth = (val: string) => {
        if (!val) return '';
        const [, m] = val.split('-');
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return months[parseInt(m, 10) - 1] || val;
    };

    const netMin = Math.min(...series.map((s) => s.net));
    const netMax = Math.max(...series.map((s) => s.net));
    const netPadding = Math.max(Math.abs(netMin), Math.abs(netMax)) * 0.15 || 10000;
    const netDomain: [number, number] = [
        netMin < 0 ? Math.floor((netMin - netPadding) / 1000) * 1000 : 0,
        Math.ceil((netMax + netPadding) / 1000) * 1000,
    ];

    return (
        <WidgetShell eyebrow="Forward Projection" title="Cashflow Forecast">
            <div className="space-y-5">
                {/* Summary Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 border border-slate-200 bg-background space-y-1">
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">CURRENT NET WORTH</span>
                        <p className="text-lg font-mono font-bold text-slate-900 tabular-nums">{formatCurrency(summary.current_net_worth)}</p>
                    </div>
                    <div className="p-3.5 border border-slate-200 bg-background space-y-1">
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">6-MONTH OUTLOOK</span>
                        <p className={`text-lg font-mono font-bold tabular-nums ${netChange >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                            {formatCurrency(summary.projected_net_worth)}
                        </p>
                        <p className={`text-[10px] font-mono font-bold tabular-nums ${netChange >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                            {netChange >= 0 ? '+' : ''}{formatCurrency(netChange)} ({netChangePct >= 0 ? '+' : ''}{netChangePct.toFixed(1)}%)
                        </p>
                    </div>
                    <div className="p-3.5 border border-slate-200 bg-background space-y-1">
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider block">MONTHLY NET FLOW</span>
                        <div className="flex items-baseline gap-2">
                            <p className={`text-lg font-mono font-bold tabular-nums ${summary.avg_monthly_income - summary.avg_monthly_expense >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                                {formatCurrency(summary.avg_monthly_income - summary.avg_monthly_expense)}
                            </p>
                            <span className="text-[10px] font-mono text-slate-500">/mo avg</span>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500">
                            <span>In {formatCurrency(summary.avg_monthly_income)}</span>
                            <span>Out {formatCurrency(summary.avg_monthly_expense)}</span>
                        </div>
                    </div>
                </div>

                {/* Deficit Warning */}
                {summary.deficit_warning && (
                    <div className="flex items-center gap-3 p-3.5 border border-rose-300 bg-rose-50">
                        <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                        <div className="min-w-0">
                            <span className="text-[11px] font-mono font-bold text-rose-800 block">
                                Cash deficit projected for {formatFullMonth(summary.deficit_warning)}
                            </span>
                            <span className="text-[10px] font-mono text-rose-600">
                                Consider reducing expenses or increasing income before this date
                            </span>
                        </div>
                    </div>
                )}

                {/* View Tabs */}
                <div className="flex border border-slate-900 text-xs font-mono w-full sm:max-w-sm">
                    <button
                        type="button"
                        onClick={() => setActiveView('cashflow')}
                        aria-pressed={activeView === 'cashflow'}
                        className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                            activeView === 'cashflow' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        Income vs Expense
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveView('net')}
                        aria-pressed={activeView === 'net'}
                        className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${
                            activeView === 'net' ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'
                        }`}
                    >
                        Net Cashflow
                    </button>
                </div>

                {/* Charts (series guaranteed non-empty by the guard above) */}
                <div className="h-[260px] sm:h-[320px] w-full min-w-0">
                        <ResponsiveContainer width="100%" height="100%">
                            {activeView === 'cashflow' ? (
                                <ComposedChart data={series} margin={{ top: 10, right: 15, left: 5, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                    <XAxis
                                        dataKey="month"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 10, fill: '#475569', fontFamily: 'monospace' }}
                                        tickFormatter={formatMonth}
                                        dy={6}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 10, fill: '#475569', fontFamily: 'monospace' }}
                                        tickFormatter={formatAxisCurrency}
                                        width={50}
                                    />
                                    <Tooltip
                                        content={<CashflowTooltip />}
                                    />
                                    {firstProjectedMonth && (
                                        <ReferenceLine
                                            x={firstProjectedMonth}
                                            stroke="#94a3b8"
                                            strokeDasharray="4 4"
                                            strokeWidth={1}
                                            label={{
                                                value: 'FORECAST →',
                                                position: 'insideTopRight',
                                                fill: '#94a3b8',
                                                fontSize: 9,
                                                fontFamily: 'monospace',
                                                fontWeight: 'bold',
                                            }}
                                        />
                                    )}
                                    <Bar dataKey="income" fill="#0f172a" maxBarSize={24} name="Income" radius={[2, 2, 0, 0]} />
                                    <Bar dataKey="expense" fill="#94a3b8" maxBarSize={24} name="Expense" radius={[2, 2, 0, 0]} />
                                </ComposedChart>
                            ) : (
                                <ComposedChart data={series} margin={{ top: 10, right: 15, left: 5, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                    <XAxis
                                        dataKey="month"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 10, fill: '#475569', fontFamily: 'monospace' }}
                                        tickFormatter={formatMonth}
                                        dy={6}
                                    />
                                    <YAxis
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fontSize: 10, fill: '#475569', fontFamily: 'monospace' }}
                                        tickFormatter={formatAxisCurrency}
                                        domain={netDomain}
                                        width={50}
                                    />
                                    <Tooltip
                                        content={({ active, payload, label }: any) => {
                                            if (!active || !payload?.length) return null;
                                            const val = Number(payload[0]?.value) || 0;
                                            return (
                                                <div className="bg-slate-900 border-none p-3 min-w-[140px]">
                                                    <p className="text-[11px] font-mono text-slate-400 mb-2">{label ? formatFullMonth(label) : ''}</p>
                                                    <div className="flex items-center justify-between gap-4 text-[12px] font-mono">
                                                        <span className="text-slate-300">Net Cashflow</span>
                                                        <span className={`font-bold tabular-nums ${val >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                                            {val >= 0 ? '+' : ''}{formatCurrency(val)}
                                                        </span>
                                                    </div>
                                                </div>
                                            );
                                        }}
                                    />
                                    {firstProjectedMonth && (
                                        <ReferenceLine
                                            x={firstProjectedMonth}
                                            stroke="#94a3b8"
                                            strokeDasharray="4 4"
                                            strokeWidth={1}
                                            label={{
                                                value: 'FORECAST →',
                                                position: 'insideTopRight',
                                                fill: '#94a3b8',
                                                fontSize: 9,
                                                fontFamily: 'monospace',
                                                fontWeight: 'bold',
                                            }}
                                        />
                                    )}
                                    <ReferenceLine y={0} stroke="#0f172a" strokeWidth={1} />
                                    <Bar
                                        dataKey="net"
                                        maxBarSize={24}
                                        name="Net Cashflow"
                                        radius={[2, 2, 0, 0]}
                                    >
                                        {series.map((entry, index) => (
                                            <Cell
                                                key={index}
                                                fill={entry.net >= 0 ? '#0f172a' : '#dc2626'}
                                            />
                                        ))}
                                    </Bar>
                                </ComposedChart>
                            )}
                        </ResponsiveContainer>
                    </div>

                {/* Legend */}
                <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between text-[10px] font-mono text-slate-500 gap-2">
                    <div className="flex items-center gap-4">
                        {activeView === 'cashflow' ? (
                            <>
                                <div className="flex items-center gap-1.5">
                                    <span className="h-3 w-3 bg-slate-900 inline-block" />
                                    <span className="font-bold text-slate-900">INCOME</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <span className="h-3 w-3 bg-slate-400 inline-block" />
                                    <span className="font-bold text-slate-700">EXPENSE</span>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="flex items-center gap-1.5">
                                    <span className="h-3 w-3 bg-slate-900 inline-block" />
                                    <span className="font-bold text-slate-900">POSITIVE NET</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <span className="h-3 w-3 bg-rose-600 inline-block" />
                                    <span className="font-bold text-rose-700">NEGATIVE NET</span>
                                </div>
                            </>
                        )}
                    </div>
                    <span className="uppercase">{series.length}-Month Forward Projection</span>
                </div>
            </div>
        </WidgetShell>
    );
}
