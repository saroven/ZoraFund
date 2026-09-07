import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { Ban, LineChart, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import DataView, { Column } from '@/Components/DataView';
import DatePicker from '@/Components/DatePicker';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import StatusPill from '@/Components/StatusPill';
import TextInput from '@/Components/TextInput';
import { formatCurrency, formatDisplayDate, formatNumber } from '@/lib/formatters';
import InvestNav from './InvestNav';
import type { BrokerAccount, Instrument, LiquidAccount, MarketConfig, Trade } from './types';
const selectClass = 'border-2 border-slate-900 bg-white px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900';

interface Props {
    accounts: BrokerAccount[];
    liquidAccounts: LiquidAccount[];
    trades: Trade[];
    instruments?: Instrument[];
    marketConfig: MarketConfig;
}

export default function Trades({ accounts = [], liquidAccounts = [], trades = [], instruments = [], marketConfig }: Props) {
    const { url } = usePage();
    const [searchQuery, setSearchQuery] = useState(() =>
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('search') || '' : '',
    );
    useEffect(() => {
        try {
            const param = new URL(url as string, window.location.origin).searchParams.get('search') || '';
            setSearchQuery(param);
        } catch {
            /* keep current */
        }
    }, [url]);

    const [isTradeOpen, setIsTradeOpen] = useState(false);
    const [voidTarget, setVoidTarget] = useState<Trade | null>(null);
    const identity = accounts[0] ?? null;

    const closeVoid = () => setVoidTarget(null);
    const submitVoid = () => {
        if (!voidTarget) return;
        router.post(route('investments.trades.void', voidTarget.id), {}, {
            onSuccess: () => closeVoid(),
        });
    };

    const trade = useForm({
        brokerage_account_id: identity?.id ?? '', account_id: '', symbol: '', exchange: 'DSE', trade_kind: 'regular',
        side: 'BUY', qty: '', price: '', executed_at: new Date().toISOString().slice(0, 10),
    });
    const openTrade = () => {
        trade.clearErrors();
        trade.setData({
            brokerage_account_id: identity?.id ?? '', account_id: '', symbol: '', exchange: 'DSE', trade_kind: 'regular',
            side: 'BUY', qty: '', price: '', executed_at: new Date().toISOString().slice(0, 10),
        });
        setIsTradeOpen(true);
    };
    const closeTrade = () => { setIsTradeOpen(false); trade.reset(); trade.clearErrors(); };

    const submitTrade = (e: React.FormEvent) => {
        e.preventDefault();
        trade.transform((data) => ({
            ...data,
            brokerage_account_id: identity?.id || data.brokerage_account_id || '',
        }));
        trade.post(route('investments.trades.store'), {
            preserveScroll: true,
            onSuccess: () => closeTrade(),
        });
    };

    const feePreview = (() => {
        const q = Number(trade.data.qty) || 0;
        const p = Number(trade.data.price) || 0;
        const t = q * p;
        const b = t * (Number(identity?.fee_rate) || 0.004);
        const kind = trade.data.trade_kind;
        const laga = kind === 'bond'
            ? Number(marketConfig?.bond_fee_flat ?? 50)
            : t * Number(kind === 'block' ? marketConfig?.laga_block_rate ?? 0.000125 : marketConfig?.laga_rate ?? 0.00025);
        const ait = t * Number(marketConfig?.ait_rate ?? 0.0005);
        const net = trade.data.side === 'BUY' ? t + b + ait + laga : t - b - ait - laga;
        const feePct = (b + ait + laga) / (t || 1);
        const bp = p * (1 + feePct) / (1 - feePct);
        return { t, b, ait, laga, net, bp };
    })();

    const filtered = trades.filter((t) => {
        const q = searchQuery.toLowerCase();
        if (!q) return true;
        const sym = t.instrument?.symbol?.toLowerCase() || '';
        return `${t.side} ${t.qty} ${t.price} ${sym}`.toLowerCase().includes(q);
    });

    const columns: Column<Trade>[] = [
        {
            key: 'exec', header: 'Execution',
            render: (t) => (
                <div className="flex items-center gap-3">
                    <div className="h-8 w-8 border border-slate-300 bg-background flex items-center justify-center shrink-0">
                        <LineChart className="h-4 w-4 text-slate-900" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2">
                            {t.instrument?.symbol && (
                                <span className="font-mono font-bold text-xs px-1.5 py-0.5 bg-slate-900 text-white rounded-none">
                                    {t.instrument.symbol}
                                </span>
                            )}
                            <span className="font-bold text-slate-900">{formatNumber(t.qty)} @ {formatNumber(t.price, 2)}</span>
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mt-0.5">
                            {formatDisplayDate(t.executed_at)} {t.instrument?.exchange ? `· ${t.instrument.exchange}` : ''}
                        </span>
                    </div>
                </div>
            ),
        },
        {
            key: 'side', header: 'Side',
            render: (t) => (
                <StatusPill variant={t.side === 'BUY' ? 'info' : 'success'}>{t.side}</StatusPill>
            ),
        },
        {
            key: 'net', header: 'Net Amount', align: 'right',
            render: (t) => (
                <span className="text-xs font-mono font-bold tabular-nums text-slate-900">{formatCurrency(t.net_amount)}</span>
            ),
        },
        {
            key: 'actions', header: 'Actions', align: 'right',
            render: (t) => (
                <button
                    type="button"
                    onClick={() => setVoidTarget(t)}
                    className="px-3 py-1 text-slate-700 hover:text-rose-700 border border-slate-300 hover:border-rose-700 transition-colors inline-flex items-center gap-1 cursor-pointer text-xs font-mono font-bold"
                    title="Void execution"
                >
                    <Ban className="h-3 w-3" />
                    <span>Void</span>
                </button>
            ),
        },
    ];

    return (
        <AppLayout header="Trade Executions">
            <Head title="Trade Executions" />
            <div className="space-y-6 font-sans">
                <InvestNav />
                <div className="pb-4 border-b border-slate-200">
                    <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">LEDGER ACTIVITY</span>
                    <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Trade Executions</h2>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">EXECUTIONS</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{trades.length}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Audited entries</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">BUY VOLUME</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{formatCurrency(trades.filter((t) => t.side === 'BUY').reduce((s, t) => s + Number(t.net_amount || 0), 0))}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Net paid</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">SELL PROCEEDS</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{formatCurrency(trades.filter((t) => t.side === 'SELL').reduce((s, t) => s + Number(t.net_amount || 0), 0))}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Net received</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">TRADING AS</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{identity?.client_code || identity?.bo_id || '—'}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">{identity?.label || 'No identity'}</span>
                    </div>
                </div>

                <DataView<Trade>
                    data={filtered}
                    columns={columns}
                    cardRenderer={(t) => (
                        <div className="border-2 border-slate-900 bg-white p-6 space-y-6 h-full">
                            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                                <div className="flex items-center gap-3">
                                    <div className="h-10 w-10 border border-slate-300 bg-background flex items-center justify-center">
                                        <LineChart className="h-4 w-4 text-slate-900" />
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            {t.instrument?.symbol && (
                                                <span className="font-mono font-bold text-xs px-1.5 py-0.5 bg-slate-900 text-white rounded-none">
                                                    {t.instrument.symbol}
                                                </span>
                                            )}
                                            <h4 className="font-serif font-bold text-base text-slate-900">{formatNumber(t.qty)} @ {formatNumber(t.price, 2)}</h4>
                                        </div>
                                        <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mt-0.5">
                                            {formatDisplayDate(t.executed_at)} {t.instrument?.exchange ? `· ${t.instrument.exchange}` : ''}
                                        </span>
                                    </div>
                                </div>
                                <StatusPill variant={t.side === 'BUY' ? 'info' : 'success'}>{t.side}</StatusPill>
                            </div>
                            <div className="text-3xl font-mono font-bold text-slate-900 tabular-nums">{formatCurrency(t.net_amount)}</div>
                        </div>
                    )}
                    keyExtractor={(t) => t.id}
                    title="Trade Executions"
                    subtitle="AUDITED ENTRIES"
                    searchable
                    searchValue={searchQuery}
                    onSearchChange={(v) => setSearchQuery(v)}
                    searchPlaceholder="Search side, qty, price..."
                    emptyMessage="No records found matching your criteria."
                    defaultView="list"
                    headerActions={
                        identity ? (
                            <button
                                type="button"
                                onClick={openTrade}
                                className="inline-flex items-center gap-1 px-3 py-1.5 h-9 text-xs font-mono font-bold border-2 border-slate-900 bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                <Plus className="h-3.5 w-3.5" /><span>Record Trade</span>
                            </button>
                        ) : undefined
                    }
                />

                <Modal show={isTradeOpen} onClose={closeTrade} maxWidth="2xl">
                    <form onSubmit={submitTrade} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">LEDGER ENTRY</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">Record Trade Execution</h2>
                            </div>
                            <button type="button" onClick={closeTrade} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {Object.keys(trade.errors).length > 0 && (
                            <div className="p-3 bg-rose-50 border-2 border-rose-900 text-rose-900 text-xs font-mono space-y-1">
                                <p className="font-bold uppercase tracking-wider">Please correct the errors below:</p>
                                <ul className="list-disc list-inside space-y-0.5">
                                    {Object.entries(trade.errors).map(([field, err]) => (
                                        <li key={field}>{err}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        <div className="space-y-1">
                            <div className="flex border-2 border-slate-900 text-xs font-mono">
                                {(['BUY', 'SELL'] as const).map((s) => (
                                    <button
                                        key={s}
                                        type="button"
                                        onClick={() => trade.setData('side', s)}
                                        aria-pressed={trade.data.side === s}
                                        className={`flex-1 py-2 font-bold uppercase transition-colors cursor-pointer ${trade.data.side === s ? 'bg-slate-900 text-white' : 'bg-white text-slate-900 hover:bg-slate-50'}`}
                                    >
                                        {s === 'BUY' ? 'Buy' : 'Sell'}
                                    </button>
                                ))}
                            </div>
                            <InputError message={trade.errors.side} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel value="Liquid Account*" />
                            <select
                                className={`${selectClass} w-full mt-1 ${trade.errors.account_id ? 'border-rose-500 ring-1 ring-rose-500' : ''}`}
                                value={trade.data.account_id}
                                onChange={(e) => trade.setData('account_id', e.target.value)}
                            >
                                <option value="">Select…</option>
                                {liquidAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                            </select>
                            <InputError message={trade.errors.account_id} className="mt-1.5" />
                            <InputError message={trade.errors.brokerage_account_id} className="mt-1.5" />
                            <p className="text-[11px] font-mono text-slate-500 mt-1.5">Trading as {identity?.label} · {identity?.client_code || identity?.bo_id || ''}</p>
                        </div>

                        <div>
                            <InputLabel htmlFor="trade-symbol" value="Symbol (e.g. GP)*" />
                            <TextInput
                                id="trade-symbol"
                                list="instrument-symbols"
                                className={`w-full mt-1 font-mono uppercase ${trade.errors.symbol ? 'border-rose-500 ring-1 ring-rose-500' : ''}`}
                                value={trade.data.symbol}
                                onChange={(e) => trade.setData('symbol', e.target.value.toUpperCase())}
                                placeholder="TYPE OR SELECT SYMBOL..."
                            />
                            <datalist id="instrument-symbols">
                                {instruments.map((i) => (
                                    <option key={i.id} value={i.symbol}>{i.symbol} - {i.name || i.category}</option>
                                ))}
                            </datalist>
                            <InputError message={trade.errors.symbol} className="mt-1.5" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <InputLabel htmlFor="trade-qty" value="Quantity*" />
                                <TextInput
                                    id="trade-qty"
                                    type="number"
                                    step="0.00000001"
                                    className={`w-full mt-1 ${trade.errors.qty ? 'border-rose-500 ring-1 ring-rose-500' : ''}`}
                                    value={trade.data.qty}
                                    onChange={(e) => trade.setData('qty', e.target.value)}
                                />
                                <InputError message={trade.errors.qty} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel htmlFor="trade-price" value="Price (BDT)*" />
                                <TextInput
                                    id="trade-price"
                                    type="number"
                                    step="0.01"
                                    className={`w-full mt-1 ${trade.errors.price ? 'border-rose-500 ring-1 ring-rose-500' : ''}`}
                                    value={trade.data.price}
                                    onChange={(e) => trade.setData('price', e.target.value)}
                                />
                                <InputError message={trade.errors.price} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <InputLabel value="Exchange" />
                                <select
                                    className={`${selectClass} w-full mt-1 ${trade.errors.exchange ? 'border-rose-500 ring-1 ring-rose-500' : ''}`}
                                    value={trade.data.exchange}
                                    onChange={(e) => trade.setData('exchange', e.target.value)}
                                >
                                    <option>DSE</option><option>CSE</option><option>NAV</option><option>BANK</option>
                                </select>
                                <InputError message={trade.errors.exchange} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel value="Trade Kind" />
                                <select
                                    className={`${selectClass} w-full mt-1 ${trade.errors.trade_kind ? 'border-rose-500 ring-1 ring-rose-500' : ''}`}
                                    value={trade.data.trade_kind}
                                    onChange={(e) => trade.setData('trade_kind', e.target.value)}
                                >
                                    <option value="regular">Regular (laga 0.025%)</option>
                                    <option value="block">Block ≥50L (laga 0.0125%)</option>
                                    <option value="bond">Bond (Tk50 flat)</option>
                                </select>
                                <InputError message={trade.errors.trade_kind} className="mt-1.5" />
                            </div>
                        </div>

                        <div>
                            <InputLabel value="Execution Date*" />
                            <DatePicker
                                value={trade.data.executed_at}
                                onChange={(v) => trade.setData('executed_at', v)}
                                placeholder="Select Date"
                                className="w-full mt-1"
                            />
                            <InputError message={trade.errors.executed_at} className="mt-1.5" />
                        </div>

                        <div className="border-2 border-slate-900 bg-slate-50 p-4 font-mono text-xs text-slate-900 space-y-1">
                            <div className="flex justify-between"><span>TURNOVER</span><span className="font-bold tabular-nums">{formatCurrency(feePreview.t)}</span></div>
                            <div className="flex justify-between"><span>BROKERAGE + AIT + LAGA</span><span className="font-bold tabular-nums">{formatCurrency(feePreview.b + feePreview.ait + feePreview.laga)}</span></div>
                            <div className="flex justify-between border-t-2 border-slate-900 pt-1 font-bold"><span>NET {trade.data.side}</span><span className="tabular-nums">{formatCurrency(feePreview.net)}</span></div>
                            <div className="flex justify-between"><span>BREAKEVEN SELL</span><span className="font-bold tabular-nums">{feePreview.bp.toFixed(2)}</span></div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closeTrade}>Cancel</SecondaryButton>
                            <PrimaryButton disabled={trade.processing}>Save Trade</PrimaryButton>
                        </div>
                    </form>
                </Modal>

                <Modal show={!!voidTarget} onClose={closeVoid} maxWidth="md">
                    <div className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-rose-700 block">VOID EXECUTION</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">Void Trade Execution</h2>
                            </div>
                            <button type="button" onClick={closeVoid} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        {voidTarget && (
                            <div className="p-4 bg-rose-50 border-2 border-rose-900 text-xs font-mono space-y-1 text-rose-900">
                                <p className="font-bold uppercase tracking-wider">Are you sure you want to void this execution?</p>
                                <p>{voidTarget.instrument?.symbol ? `${voidTarget.instrument.symbol} · ` : ''}{voidTarget.side} {formatNumber(voidTarget.qty)} units @ {formatNumber(voidTarget.price, 2)} BDT ({formatCurrency(voidTarget.net_amount)})</p>
                                <p className="text-[11px] text-rose-700 mt-1">A compensating ledger entry will be posted to preserve audit history.</p>
                            </div>
                        )}
                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closeVoid}>Cancel</SecondaryButton>
                            <button
                                type="button"
                                onClick={submitVoid}
                                className="inline-flex items-center justify-center px-4 py-2 bg-rose-700 border-2 border-slate-900 text-xs font-mono font-bold text-white uppercase tracking-widest hover:bg-rose-800 transition-colors cursor-pointer"
                            >
                                Confirm Void
                            </button>
                        </div>
                    </div>
                </Modal>
            </div>
        </AppLayout>
    );
}
