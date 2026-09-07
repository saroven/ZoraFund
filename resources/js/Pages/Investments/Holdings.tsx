import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import DataView from '@/Components/DataView';
import DatePicker from '@/Components/DatePicker';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import StatusPill from '@/Components/StatusPill';
import TextInput from '@/Components/TextInput';
import { formatCurrency, formatNumber } from '@/lib/formatters';
import { Pencil, TrendingUp, X } from 'lucide-react';
import InvestNav from './InvestNav';
import type { Holding, Instrument } from './types';

const selectClass = 'w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none';

interface Props {
    holdings: Holding[];
    instruments: Instrument[];
}

export default function Holdings({ holdings = [], instruments = [] }: Props) {

    // ── Category modal ──────────────────────────────────────────────────
    const [isCategoryOpen, setIsCategoryOpen] = useState(false);
    const inst = useForm({ instrument_id: '', category: 'B', sector: '', name: '' });

    function openCategory(h?: Holding) {
        if (h) {
            const match = instruments.find((i) => i.id === h.instrument_id);
            inst.setData({
                instrument_id: h.instrument_id,
                category: h.category ?? 'B',
                sector: match?.sector ?? '',
                name: match?.name ?? '',
            });
        } else {
            inst.reset();
        }
        setIsCategoryOpen(true);
    }

    function closeCategory() {
        setIsCategoryOpen(false);
        inst.reset();
        inst.clearErrors();
    }

    function submitCategory(e: React.FormEvent) {
        e.preventDefault();
        if (!inst.data.instrument_id) return;
        router.patch(
            route('investments.instruments.update', inst.data.instrument_id),
            { category: inst.data.category, sector: inst.data.sector, name: inst.data.name },
            { onSuccess: closeCategory },
        );
    }

    // ── Price modal ─────────────────────────────────────────────────────
    const [isPriceOpen, setIsPriceOpen] = useState(false);
    const price = useForm({ instrument_id: '', price_date: new Date().toISOString().slice(0, 10), close: '' });

    function openPrice(h?: Holding) {
        if (h) {
            price.setData((prev) => ({ ...prev, instrument_id: h.instrument_id }));
        } else {
            price.reset();
        }
        setIsPriceOpen(true);
    }

    function closePrice() {
        setIsPriceOpen(false);
        price.reset();
        price.clearErrors();
    }

    function submitPrice(e: React.FormEvent) {
        e.preventDefault();
        router.post(route('investments.prices.store'), price.data, { onSuccess: closePrice });
    }

    return (
        <AppLayout header="Holdings">
            <Head title="Holdings" />
            <div className="space-y-6 font-sans">
                <InvestNav />

                {/* ── Page Header ─────────────────────────────────────── */}
                <div className="pb-4 border-b border-slate-200 flex items-end justify-between gap-4">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">WEALTH ALLOCATION</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Holdings by Symbol</h2>
                    </div>
                    <button
                        type="button"
                        onClick={() => openPrice()}
                        className="inline-flex items-center gap-1 px-3 py-1.5 h-9 text-xs font-mono font-bold border-2 border-slate-900 bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    >
                        <TrendingUp className="h-3.5 w-3.5" /><span>Record Price</span>
                    </button>
                </div>

                {/* ── Summary Tiles ────────────────────────────────────── */}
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

                {/* ── Holdings Table ───────────────────────────────────── */}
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
                        {
                            key: 'actions', header: 'Actions', align: 'right',
                            render: (h) => (
                                <div className="flex items-center justify-end gap-1">
                                    <button
                                        type="button"
                                        onClick={() => openPrice(h)}
                                        className="px-3 py-1 text-slate-700 hover:text-slate-900 border border-slate-300 hover:border-slate-900 transition-colors inline-flex items-center gap-1 cursor-pointer text-xs font-mono font-bold"
                                        title="Record closing price"
                                    >
                                        <TrendingUp className="h-3 w-3" />
                                        <span>Price</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openCategory(h)}
                                        className="px-3 py-1 text-slate-700 hover:text-slate-900 border border-slate-300 hover:border-slate-900 transition-colors inline-flex items-center gap-1 cursor-pointer text-xs font-mono font-bold"
                                        title="Edit category"
                                    >
                                        <Pencil className="h-3 w-3" />
                                        <span>Category</span>
                                    </button>
                                </div>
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
                            <div className="flex gap-2 pt-2 border-t border-slate-200">
                                <button
                                    type="button"
                                    onClick={() => openPrice(h)}
                                    className="flex-1 px-3 py-1.5 text-center text-xs font-mono font-bold border border-slate-300 text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer inline-flex items-center justify-center gap-1"
                                >
                                    <TrendingUp className="h-3 w-3" />
                                    <span>Price</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openCategory(h)}
                                    className="flex-1 px-3 py-1.5 text-center text-xs font-mono font-bold border border-slate-300 text-slate-700 hover:border-slate-900 hover:text-slate-900 transition-colors cursor-pointer inline-flex items-center justify-center gap-1"
                                >
                                    <Pencil className="h-3 w-3" />
                                    <span>Category</span>
                                </button>
                            </div>
                        </div>
                    )}
                    keyExtractor={(h) => h.instrument_id}
                    title="Holdings"
                    subtitle="PORTFOLIO POSITIONS"
                    searchable
                    emptyMessage="No open holdings."
                    defaultView="list"
                />

                {/* ── Category Modal ─────────────────────────────────────── */}
                <Modal show={isCategoryOpen} onClose={closeCategory} maxWidth="md">
                    <form onSubmit={submitCategory} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">MASTER DATA</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">Edit Instrument Category</h2>
                            </div>
                            <button type="button" onClick={closeCategory} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div>
                            <InputLabel htmlFor="cat-instrument" value="Instrument" />
                            <select
                                id="cat-instrument"
                                className={selectClass}
                                value={inst.data.instrument_id}
                                onChange={(e) => inst.setData('instrument_id', e.target.value)}
                            >
                                <option value="">Select instrument…</option>
                                {instruments.map((i) => (
                                    <option key={i.id} value={i.id}>{i.symbol} ({i.exchange}, {i.category})</option>
                                ))}
                            </select>
                            <InputError message={inst.errors.instrument_id} className="mt-1.5" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <InputLabel htmlFor="cat-category" value="Category" />
                                <select
                                    id="cat-category"
                                    className={selectClass}
                                    value={inst.data.category}
                                    onChange={(e) => inst.setData('category', e.target.value)}
                                >
                                    <option>A</option>
                                    <option>B</option>
                                    <option>G</option>
                                    <option>N</option>
                                    <option>Z</option>
                                </select>
                                <InputError message={inst.errors.category} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel htmlFor="cat-sector" value="Sector (Optional)" />
                                <TextInput
                                    id="cat-sector"
                                    className="w-full mt-1"
                                    placeholder="e.g. Banking, Pharma"
                                    value={inst.data.sector}
                                    onChange={(e) => inst.setData('sector', e.target.value)}
                                />
                                <InputError message={inst.errors.sector} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closeCategory}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={inst.processing}>Save Category</PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* ── Price Modal ────────────────────────────────────────── */}
                <Modal show={isPriceOpen} onClose={closePrice} maxWidth="md">
                    <form onSubmit={submitPrice} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">VALUATION</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">Record Closing Price</h2>
                            </div>
                            <button type="button" onClick={closePrice} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div>
                            <InputLabel htmlFor="price-instrument" value="Scrip" />
                            <select
                                id="price-instrument"
                                className={selectClass}
                                value={price.data.instrument_id}
                                onChange={(e) => price.setData('instrument_id', e.target.value)}
                            >
                                <option value="">Select instrument…</option>
                                {instruments.map((i) => (
                                    <option key={i.id} value={i.id}>{i.symbol} ({i.exchange})</option>
                                ))}
                            </select>
                            <InputError message={price.errors.instrument_id} className="mt-1.5" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <InputLabel value="Price Date" />
                                <DatePicker
                                    value={price.data.price_date}
                                    onChange={(v) => price.setData('price_date', v)}
                                    className="w-full mt-1"
                                    align="auto"
                                />
                                <InputError message={price.errors.price_date} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel htmlFor="price-close" value="Closing Price (BDT)" />
                                <TextInput
                                    id="price-close"
                                    className="w-full mt-1"
                                    placeholder="e.g. 56.50"
                                    type="number"
                                    step="0.01"
                                    value={price.data.close}
                                    onChange={(e) => price.setData('close', e.target.value)}
                                />
                                <InputError message={price.errors.close} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closePrice}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={price.processing}>Save Price</PrimaryButton>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
