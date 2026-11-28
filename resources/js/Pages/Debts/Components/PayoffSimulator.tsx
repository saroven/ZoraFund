import { useEffect, useMemo, useState } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import InputError from '@/Components/InputError';
import { X, Calculator, Loader2, TrendingDown, Zap } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from 'recharts';

interface SimDebt {
    id: string;
    name: string;
    current_balance: number;
    interest_rate: number | null;
    minimum_payment: number | null;
    status: string;
}

interface PayoffEntry {
    id: string;
    name: string;
    payoff_month: number | null;
    interest_paid: number;
}

interface StrategyResult {
    strategy: string;
    feasible: boolean;
    months: number;
    debt_free_date: string | null;
    total_interest: number;
    total_paid: number;
    starting_total: number;
    payoff_order: PayoffEntry[];
    series: Array<{ month: number; balance: number }>;
}

interface SimData {
    snowball: StrategyResult;
    avalanche: StrategyResult;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    debts: SimDebt[];
}

const STRATEGY_META: Record<string, { label: string; method: string; color: string }> = {
    snowball: { label: 'Snowball', method: 'Lowest balance first', color: '#0f172a' },
    avalanche: { label: 'Avalanche', method: 'Highest APR first', color: '#059669' },
};

function monthLabel(payoffMonth: number | null): string {
    if (payoffMonth === null) return 'Unresolved';
    const d = new Date();
    d.setMonth(d.getMonth() + payoffMonth);
    return d.toLocaleString('en-GB', { month: 'short', year: 'numeric' });
}

function SimTooltip({ active, payload, label }: any) {
    const { format } = useCurrency();
    if (!active || !payload?.length) return null;
    return (
        <div className="rounded-xl bg-white border border-slate-200 px-3 py-2 shadow-lg font-mono">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Month {label}</p>
            {payload.map((p: any) => (
                <p key={String(p.dataKey)} className="text-xs font-bold tabular-nums mt-0.5" style={{ color: p.color }}>
                    {p.name}: {format(p.value)}
                </p>
            ))}
        </div>
    );
}

function StrategyCard({ result, interestBadge, speedBadge }: { result: StrategyResult; interestBadge: boolean; speedBadge: boolean }) {
    const { format } = useCurrency();
    const meta = STRATEGY_META[result.strategy];
    return (
        <div className="border border-slate-200 bg-background p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
                <div>
                    <p className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900">{meta.label}</p>
                    <p className="text-[10px] font-mono text-slate-500 mt-0.5">{meta.method}</p>
                </div>
                <div className="flex flex-col items-end gap-1">
                    {speedBadge && (
                        <span className="text-[10px] font-mono font-bold uppercase border border-slate-900 bg-slate-900 text-white px-1.5 py-0.5 inline-flex items-center gap-1">
                            <Zap className="h-3 w-3" /> Faster
                        </span>
                    )}
                    {interestBadge && (
                        <span className="text-[10px] font-mono font-bold uppercase border border-emerald-600 bg-emerald-50 text-emerald-900 px-1.5 py-0.5 inline-flex items-center gap-1">
                            <TrendingDown className="h-3 w-3" /> Less interest
                        </span>
                    )}
                </div>
            </div>
            <div className="flex items-baseline gap-4">
                <p className="font-mono text-3xl font-bold text-slate-900 tabular-nums">
                    {result.months}
                    <span className="text-xs font-normal text-slate-500"> mo</span>
                </p>
                <p className="text-[11px] font-mono text-slate-500">debt-free by {result.debt_free_date ?? '—'}</p>
            </div>
            <div className="flex items-center justify-between text-xs font-mono border-t border-slate-200 pt-2.5">
                <span className="text-slate-500 uppercase">Total interest</span>
                <span className="font-bold text-slate-900 tabular-nums">{format(result.total_interest)}</span>
            </div>
        </div>
    );
}

export default function PayoffSimulator({ isOpen, onClose, debts }: Props) {
    const { currency, symbol, format, formatCompact } = useCurrency();
    const activeDebts = useMemo(
        () => debts.filter((d) => d.status === 'active' && Number(d.current_balance) > 0),
        [debts],
    );
    const [extra, setExtra] = useState('');
    const [data, setData] = useState<SimData | null>(null);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!isOpen || activeDebts.length === 0) return;
        setLoading(true);
        setFailed(false);
        const controller = new AbortController();
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(
                    `${route('debts.simulation')}?extra=${encodeURIComponent(extra || '0')}`,
                    {
                        headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                        signal: controller.signal,
                    },
                );
                if (res.ok) {
                    setData(await res.json());
                } else if (!controller.signal.aborted) {
                    setFailed(true);
                }
            } catch {
                if (!controller.signal.aborted) setFailed(true);
            } finally {
                if (!controller.signal.aborted) setLoading(false);
            }
        }, 350);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [isOpen, extra, activeDebts.length]);

    const chartData = useMemo(() => {
        if (!data) return [];
        const max = Math.max(data.snowball.series.length, data.avalanche.series.length) - 1;
        const snow = new Map(data.snowball.series.map((p) => [p.month, p.balance]));
        const aval = new Map(data.avalanche.series.map((p) => [p.month, p.balance]));
        let lastSnow = 0;
        let lastAval = 0;
        return Array.from({ length: max + 1 }, (_, m) => {
            if (snow.has(m)) lastSnow = snow.get(m)!;
            if (aval.has(m)) lastAval = aval.get(m)!;
            return { month: m, Snowball: lastSnow, Avalanche: lastAval };
        });
    }, [data]);

    const showInfeasible = data && (!data.snowball.feasible || !data.avalanche.feasible);
    const bothFeasible = data?.snowball.feasible && data?.avalanche.feasible;
    const faster: string | null =
        bothFeasible && data.snowball.months !== data.avalanche.months
            ? data.snowball.months < data.avalanche.months ? 'snowball' : 'avalanche'
            : null;
    const cheaper: string | null =
        bothFeasible && data.snowball.total_interest !== data.avalanche.total_interest
            ? data.snowball.total_interest < data.avalanche.total_interest ? 'snowball' : 'avalanche'
            : null;

    return (
        <Modal show={isOpen} onClose={onClose} maxWidth="5xl">
            <div className="p-6 sm:p-8 space-y-5 bg-white font-sans max-h-[85vh] overflow-y-auto">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">DEBT STRATEGY LAB</span>
                        <h2 className="font-serif text-2xl font-bold text-slate-900">Payoff Simulator</h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close simulator"
                        className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                {activeDebts.length === 0 ? (
                    <div className="py-10 text-center space-y-2 border border-dashed border-slate-300 bg-background">
                        <p className="font-serif text-lg font-bold text-slate-900">No active liabilities</p>
                        <p className="text-xs font-mono text-slate-500">Record a liability with an outstanding balance to simulate payoff strategies.</p>
                    </div>
                ) : (
                    <>
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                            <div className="max-w-xs w-full">
                                <InputLabel htmlFor="sim_extra" value={`Extra Payment Per Month (${currency})`} />
                                <div className="flex items-center border border-slate-300 bg-background px-4 py-2 mt-1">
                                    <span className="text-sm font-mono font-bold text-slate-500 mr-2">{symbol}</span>
                                    <input
                                        id="sim_extra"
                                        type="number"
                                        min="0"
                                        step="100"
                                        placeholder="0.00"
                                        value={extra}
                                        onChange={(e) => setExtra(e.target.value)}
                                        className="w-full bg-transparent text-xs font-mono font-semibold tabular-nums text-slate-900 placeholder:text-slate-400 placeholder:font-normal border-none outline-none focus:ring-0 p-0"
                                    />
                                </div>
                                <InputError message={failed ? 'Simulation failed — please retry.' : ''} className="mt-1.5" />
                            </div>
                            <p className="text-[11px] font-mono text-slate-500 flex items-start gap-1.5 max-w-sm sm:text-right">
                                <Calculator className="h-3.5 w-3.5 shrink-0 mt-px" />
                                <span>Minimums plus extra held constant; interest accrues monthly at each liability&apos;s APR.</span>
                            </p>
                        </div>

                        {loading && !data ? (
                            <div className="py-10 text-center font-mono text-xs text-slate-500 flex items-center justify-center gap-2">
                                <Loader2 className="h-4 w-4 animate-spin text-slate-900" />
                                <span>Simulating payoff strategies...</span>
                            </div>
                        ) : (
                            data && (
                                <div className={`space-y-5 transition-opacity duration-150 ${loading ? 'opacity-60' : 'opacity-100'}`}>
                                    {loading && (
                                        <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
                                            <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-700" />
                                            <span>Recalculating strategies...</span>
                                        </div>
                                    )}
                                    {showInfeasible && (
                                        <div className="p-4 border border-amber-400 bg-amber-50 text-amber-900 font-mono text-xs leading-relaxed">
                                            Minimum payments don&apos;t cover monthly interest — raise the extra payment to make either strategy feasible.
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        <StrategyCard result={data.snowball} interestBadge={cheaper === 'snowball'} speedBadge={faster === 'snowball'} />
                                        <StrategyCard result={data.avalanche} interestBadge={cheaper === 'avalanche'} speedBadge={faster === 'avalanche'} />
                                    </div>

                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                                    {bothFeasible && chartData.length > 1 && (
                                        <div className="border border-slate-200 bg-background p-4 lg:col-span-7">
                                            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500">Remaining balance over time</span>
                                                <div className="flex items-center gap-4 text-[10px] font-mono font-bold uppercase">
                                                    <span className="inline-flex items-center gap-1.5 text-slate-900">
                                                        <span className="h-2 w-4 inline-block" style={{ backgroundColor: STRATEGY_META.snowball.color }} /> Snowball
                                                    </span>
                                                    <span className="inline-flex items-center gap-1.5 text-emerald-800">
                                                        <span className="h-2 w-4 inline-block" style={{ backgroundColor: STRATEGY_META.avalanche.color }} /> Avalanche
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="h-[220px] w-full">
                                                <ResponsiveContainer width="100%" height="100%">
                                                    <LineChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                                                        <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
                                                        <XAxis
                                                            dataKey="month"
                                                            tick={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', fill: '#64748b' }}
                                                            tickLine={false}
                                                            axisLine={{ stroke: '#cbd5e1' }}
                                                            interval={Math.max(0, Math.ceil(chartData.length / 12) - 1)}
                                                            label={{ value: 'MONTHS', position: 'insideBottomRight', fontSize: 9, fill: '#94a3b8', fontFamily: 'JetBrains Mono, monospace' }}
                                                        />
                                                        <YAxis
                                                            tick={{ fontSize: 10, fontFamily: 'JetBrains Mono, monospace', fill: '#64748b' }}
                                                            tickLine={false}
                                                            axisLine={false}
                                                            tickFormatter={(v: number) => formatCompact(v)}
                                                            width={64}
                                                        />
                                                        <Tooltip content={<SimTooltip />} />
                                                        <Line type="monotone" dataKey="Snowball" name="Snowball" stroke={STRATEGY_META.snowball.color} strokeWidth={2.5} dot={false} />
                                                        <Line type="monotone" dataKey="Avalanche" name="Avalanche" stroke={STRATEGY_META.avalanche.color} strokeWidth={2.5} dot={false} />
                                                    </LineChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </div>
                                    )}

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-3 lg:col-span-5">
                                        {(['snowball', 'avalanche'] as const).map((key) => (
                                            <div key={key} className="border border-slate-200 bg-background p-4">
                                                <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 mb-3">
                                                    {STRATEGY_META[key].label} payoff order
                                                </p>
                                                <ol className="space-y-2">
                                                    {data[key].payoff_order.map((entry, i) => (
                                                        <li key={entry.id} className="flex items-center gap-3 bg-white border border-slate-200 px-3 py-2">
                                                            <span className="h-6 w-6 shrink-0 bg-slate-900 text-white font-mono text-[11px] font-bold flex items-center justify-center">
                                                                {i + 1}
                                                            </span>
                                                            <div className="min-w-0 flex-1">
                                                                <p className="text-xs font-semibold text-slate-900 truncate">{entry.name}</p>
                                                                <p className="text-[10px] font-mono text-slate-500">
                                                                    {format(entry.interest_paid)} interest
                                                                </p>
                                                            </div>
                                                            <span className="text-[10px] font-mono font-bold text-slate-900 uppercase shrink-0 text-right">
                                                                Mo {entry.payoff_month ?? '—'}
                                                                <span className="block font-normal text-slate-500 normal-case">{monthLabel(entry.payoff_month)}</span>
                                                            </span>
                                                        </li>
                                                    ))}
                                                </ol>
                                            </div>
                                        ))}
                                    </div>
                                    </div>
                                </div>
                            )
                        )}
                    </>
                )}
            </div>
        </Modal>
    );
}
