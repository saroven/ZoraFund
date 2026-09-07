import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm } from '@inertiajs/react';
import DataView from '@/Components/DataView';
import DatePicker from '@/Components/DatePicker';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SelectInput from '@/Components/SelectInput';
import StatusPill from '@/Components/StatusPill';
import TextInput from '@/Components/TextInput';
import { formatCurrency, formatNumber } from '@/lib/formatters';
import InvestNav from './InvestNav';
import type { Holding, Instrument } from './types';

interface Props {
    holdings: Holding[];
    instruments: Instrument[];
}

export default function Holdings({ holdings = [], instruments = [] }: Props) {
    const inst = useForm({ instrument_id: '', category: 'B', sector: '', name: '' });
    const price = useForm({ instrument_id: '', price_date: new Date().toISOString().slice(0, 10), close: '' });

    return (
        <AppLayout header="Holdings">
            <Head title="Holdings" />
            <div className="space-y-6 font-sans">
                <InvestNav />
                <div className="pb-4 border-b border-slate-200">
                    <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">WEALTH ALLOCATION</span>
                    <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Holdings by Symbol</h2>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">OPEN POSITIONS</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{holdings.length}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Across exchanges</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">TOTAL VALUE</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{formatCurrency(holdings.reduce((s, h) => s + Number(h.value || 0), 0))}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">At latest prices</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">TOTAL GAIN / LOSS</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{formatCurrency(holdings.reduce((s, h) => s + Number(h.gain || 0), 0))}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Unrealized</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">Z-CATEGORY FLAGS</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{holdings.filter((h) => h.is_z).length}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">High-risk positions</span>
                    </div>
                </div>

                <DataView<Holding>
                    data={holdings}
                    columns={[
                        {
                            key: 'sym', header: 'Holding',
                            render: (h) => (
                                <div>
                                    <span className="font-bold text-slate-900 font-mono">{h.symbol}</span>
                                    <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mt-0.5">
                                        {h.exchange} · {formatNumber(h.qty)} units · {h.lot_count} lots
                                    </span>
                                </div>
                            ),
                        },
                        {
                            key: 'cat', header: 'Category',
                            render: (h) => (
                                <StatusPill variant={h.is_z ? 'danger' : 'neutral'}>{h.is_z ? 'Z · RISKY' : h.category}</StatusPill>
                            ),
                        },
                        {
                            key: 'val', header: 'Value', align: 'right',
                            render: (h) => (
                                <span className="text-xs font-mono font-bold tabular-nums text-slate-900">{formatCurrency(h.value)}</span>
                            ),
                        },
                        {
                            key: 'pl', header: 'P/L', align: 'right',
                            render: (h) => (
                                <span className={`text-xs font-mono font-bold tabular-nums ${h.gain >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                                    {h.gain >= 0 ? '+' : ''}{formatCurrency(h.gain)} ({h.gain_pct}%)
                                </span>
                            ),
                        },
                    ]}
                    cardRenderer={(h) => (
                        <div className="border-2 border-slate-900 bg-white p-6 space-y-4 h-full">
                            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                                <h4 className="font-mono font-bold text-slate-900">{h.symbol}</h4>
                                <StatusPill variant={h.is_z ? 'danger' : 'neutral'}>{h.is_z ? 'Z · RISKY' : h.category}</StatusPill>
                            </div>
                            <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums">{formatCurrency(h.value)}</div>
                            <span className={`text-xs font-mono font-bold ${h.gain >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                                {h.gain >= 0 ? '+' : ''}{formatCurrency(h.gain)} ({h.gain_pct}%)
                            </span>
                        </div>
                    )}
                    keyExtractor={(h) => h.instrument_id}
                    title="Holdings"
                    subtitle="PORTFOLIO POSITIONS"
                    searchable
                    emptyMessage="No open holdings."
                    defaultView="list"
                />

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                        <div className="pb-4 border-b border-slate-200">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">MASTER DATA</span>
                            <h3 className="font-serif text-2xl font-bold text-slate-900">Instrument Category</h3>
                        </div>
                        <form
                            className="space-y-3"
                            onSubmit={(e) => { e.preventDefault(); if (inst.data.instrument_id) router.patch(route('investments.instruments.update', inst.data.instrument_id), { category: inst.data.category, sector: inst.data.sector, name: inst.data.name }, { onSuccess: () => inst.reset() }); }}
                        >
                            <div>
                                <SelectInput className="w-full" value={inst.data.instrument_id} onChange={(e) => inst.setData('instrument_id', e.target.value)}>
                                    <option value="">Instrument…</option>
                                    {instruments.map((i) => <option key={i.id} value={i.id}>{i.symbol} ({i.exchange}, {i.category})</option>)}
                                </SelectInput>
                                <InputError message={inst.errors.instrument_id} className="mt-1" />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <SelectInput value={inst.data.category} onChange={(e) => inst.setData('category', e.target.value)}>
                                        <option>A</option><option>B</option><option>G</option><option>N</option><option>Z</option>
                                    </SelectInput>
                                    <InputError message={inst.errors.category} className="mt-1" />
                                </div>
                                <div>
                                    <TextInput className="w-full" placeholder="Sector" value={inst.data.sector} onChange={(e) => inst.setData('sector', e.target.value)} />
                                    <InputError message={inst.errors.sector} className="mt-1" />
                                </div>
                            </div>
                            <PrimaryButton disabled={inst.processing}>Save Category</PrimaryButton>
                        </form>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                        <div className="pb-4 border-b border-slate-200">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">VALUATION</span>
                            <h3 className="font-serif text-2xl font-bold text-slate-900">Record Price</h3>
                        </div>
                        <form
                            className="space-y-3"
                            onSubmit={(e) => { e.preventDefault(); router.post(route('investments.prices.store'), price.data, { onSuccess: () => price.reset() }); }}
                        >
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <SelectInput value={price.data.instrument_id} onChange={(e) => price.setData('instrument_id', e.target.value)}>
                                        <option value="">Scrip…</option>
                                        {instruments.map((i) => <option key={i.id} value={i.id}>{i.symbol}</option>)}
                                    </SelectInput>
                                    <InputError message={price.errors.instrument_id} className="mt-1" />
                                </div>
                                <div>
                                    <DatePicker value={price.data.price_date} onChange={(v) => price.setData('price_date', v)} className="w-full" />
                                    <InputError message={price.errors.price_date} className="mt-1" />
                                </div>
                                <div>
                                    <TextInput className="w-full" placeholder="Close*" type="number" value={price.data.close} onChange={(e) => price.setData('close', e.target.value)} />
                                    <InputError message={price.errors.close} className="mt-1" />
                                </div>
                            </div>
                            <PrimaryButton disabled={price.processing}>Save Price</PrimaryButton>
                        </form>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
