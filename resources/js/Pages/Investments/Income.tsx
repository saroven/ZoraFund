import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { CheckCheck, Plus, RotateCcw, X } from 'lucide-react';
import DatePicker from '@/Components/DatePicker';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import TextInput from '@/Components/TextInput';
import { formatCurrency, formatDisplayDate } from '@/lib/formatters';
import InvestNav from './InvestNav';
import type { BrokerAccount, Instrument, LiquidAccount } from './types';

const selectClass = 'w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none';

interface Props {
    accounts: BrokerAccount[];
    liquidAccounts: LiquidAccount[];
    instruments: Instrument[];
    actions: { id: string; type: string; record_date: string; status: string }[];
    ipos: { id: string; amount_blocked: number; status: string }[];
    payouts: { id: string; gross: number; tds: number; net: number }[];
}

export default function Income({ accounts = [], liquidAccounts = [], instruments = [], actions = [], ipos = [], payouts = [] }: Props) {
    const identity = accounts[0] ?? null;

    // ── Corporate Action modal ───────────────────────────────────────────
    const [isActionOpen, setIsActionOpen] = useState(false);
    const action = useForm({ instrument_id: '', type: 'cash_dividend', ratio: '', cash_per_share: '', record_date: new Date().toISOString().slice(0, 10), account_id: '', brokerage_account_id: '', tds_rate: '0' });

    function closeAction() { setIsActionOpen(false); action.reset(); action.clearErrors(); }
    function submitAction(e: React.FormEvent) {
        e.preventDefault();
        router.post(route('investments.actions.store'), { ...action.data, brokerage_account_id: action.data.brokerage_account_id || identity?.id }, { onSuccess: closeAction });
    }

    // ── IPO Application modal ────────────────────────────────────────────
    const [isIpoOpen, setIsIpoOpen] = useState(false);
    const ipo = useForm({ instrument_id: '', amount_blocked: '' });

    function closeIpo() { setIsIpoOpen(false); ipo.reset(); ipo.clearErrors(); }
    function submitIpo(e: React.FormEvent) {
        e.preventDefault();
        router.post(route('investments.ipos.store'), { ...ipo.data, brokerage_account_id: identity?.id }, { onSuccess: closeIpo });
    }

    // ── IPO Allotment modal ──────────────────────────────────────────────
    const [allotTarget, setAllotTarget] = useState<{ id: string; amount_blocked: number } | null>(null);
    const allotForm = useForm({ qty: '', offer_price: '10' });

    const closeAllot = () => { setAllotTarget(null); allotForm.reset(); allotForm.clearErrors(); };
    const submitAllot = (e: React.FormEvent) => {
        e.preventDefault();
        if (!allotTarget) return;
        allotForm.post(route('investments.ipos.allot', allotTarget.id), { onSuccess: closeAllot });
    };

    const incomeTotal = payouts.reduce((s, p) => s + Number(p.net || 0), 0);

    return (
        <AppLayout header="Income & IPO">
            <Head title="Income & IPO" />
            <div className="space-y-6 font-sans">
                <InvestNav />

                {/* ── Page Header ─────────────────────────────────────── */}
                <div className="pb-4 border-b border-slate-200 flex items-end justify-between gap-4">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">CORPORATE YIELD</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Income & IPO</h2>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => setIsIpoOpen(true)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 h-9 text-xs font-mono font-bold border-2 border-slate-900 bg-white text-slate-900 hover:bg-slate-50 transition-colors cursor-pointer"
                        >
                            <Plus className="h-3.5 w-3.5" /><span>Apply IPO</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsActionOpen(true)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 h-9 text-xs font-mono font-bold border-2 border-slate-900 bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
                        >
                            <Plus className="h-3.5 w-3.5" /><span>Record Action</span>
                        </button>
                    </div>
                </div>

                {/* ── Summary Tiles ────────────────────────────────────── */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">DIVIDEND INCOME</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{formatCurrency(incomeTotal)}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">{payouts.length} payouts received</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">CORPORATE ACTIONS</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{actions.length}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Declared & applied</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">IPO APPLICATIONS</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{ipos.length}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Tracked lots</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">BLOCKED IN IPO</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{formatCurrency(ipos.filter((o) => o.status === 'applied').reduce((s, o) => s + Number(o.amount_blocked || 0), 0))}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Awaiting lottery</span>
                    </div>
                </div>

                {/* ── Corporate Actions List ───────────────────────────── */}
                <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                    <div className="pb-4 border-b border-slate-200">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">DIVIDENDS / BONUS / SPLITS</span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">Corporate Actions</h3>
                    </div>
                    {actions.length > 0 ? actions.slice(0, 10).map((a) => (
                        <div key={a.id} className="flex justify-between font-mono text-xs py-1 border-b border-slate-100">
                            <span className="font-bold">{a.type}</span>
                            <span className="text-slate-500">{formatDisplayDate(a.record_date)} · {a.status.toUpperCase()}</span>
                        </div>
                    )) : (
                        <p className="text-xs font-mono text-slate-500 py-4 text-center">No corporate actions recorded yet.</p>
                    )}
                </div>

                {/* ── IPO Applications List ────────────────────────────── */}
                <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                    <div className="pb-4 border-b border-slate-200">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">PRIMARY MARKET</span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">IPO Applications</h3>
                    </div>
                    {ipos.length > 0 ? ipos.map((o) => (
                        <div key={o.id} className="flex items-center justify-between font-mono text-xs py-1 border-b border-slate-100">
                            <span className="font-bold">{formatCurrency(o.amount_blocked)} · {o.status.toUpperCase()}</span>
                            <span className="flex gap-1">
                                {o.status === 'applied' && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={() => { setAllotTarget(o); allotForm.setData({ qty: '', offer_price: '10' }); allotForm.clearErrors(); }}
                                            className="px-3 py-1 text-xs font-mono font-bold text-slate-700 hover:text-slate-900 border border-slate-300 hover:border-slate-900 transition-colors inline-flex items-center gap-1 cursor-pointer"
                                        >
                                            <CheckCheck className="h-3 w-3" />
                                            <span>Allot</span>
                                        </button>
                                        <button type="button" onClick={() => router.post(route('investments.ipos.refund', o.id))} className="px-3 py-1 text-xs font-mono font-bold text-slate-700 hover:text-rose-700 border border-slate-300 hover:border-rose-700 transition-colors inline-flex items-center gap-1 cursor-pointer">
                                            <RotateCcw className="h-3 w-3" />
                                            <span>Refund</span>
                                        </button>
                                    </>
                                )}
                            </span>
                        </div>
                    )) : (
                        <p className="text-xs font-mono text-slate-500 py-4 text-center">No IPO applications yet.</p>
                    )}
                </div>

                {/* ── Corporate Action Modal ───────────────────────────── */}
                <Modal show={isActionOpen} onClose={closeAction} maxWidth="lg">
                    <form onSubmit={submitAction} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">CORPORATE YIELD</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">Record Corporate Action</h2>
                            </div>
                            <button type="button" onClick={closeAction} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <InputLabel htmlFor="action-instrument" value="Instrument*" />
                                <select
                                    id="action-instrument"
                                    className={selectClass}
                                    value={action.data.instrument_id}
                                    onChange={(e) => action.setData('instrument_id', e.target.value)}
                                >
                                    <option value="">Select instrument…</option>
                                    {instruments.map((i) => <option key={i.id} value={i.id}>{i.symbol}</option>)}
                                </select>
                                <InputError message={action.errors.instrument_id} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel htmlFor="action-type" value="Action Type*" />
                                <select
                                    id="action-type"
                                    className={selectClass}
                                    value={action.data.type}
                                    onChange={(e) => action.setData('type', e.target.value)}
                                >
                                    <option value="cash_dividend">Cash Dividend</option>
                                    <option value="stock">Stock / Bonus</option>
                                    <option value="split">Split</option>
                                    <option value="right">Right</option>
                                </select>
                                <InputError message={action.errors.type} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <InputLabel htmlFor="action-value" value={action.data.type === 'cash_dividend' ? 'Cash Per Share (BDT)*' : 'Ratio*'} />
                                <TextInput
                                    id="action-value"
                                    className="w-full mt-1"
                                    placeholder={action.data.type === 'cash_dividend' ? 'e.g. 2.50' : 'e.g. 1:5'}
                                    value={action.data.type === 'cash_dividend' ? action.data.cash_per_share : action.data.ratio}
                                    onChange={(e) => {
                                        if (action.data.type === 'cash_dividend') action.setData('cash_per_share', e.target.value);
                                        else action.setData('ratio', e.target.value);
                                    }}
                                />
                                <InputError message={action.errors.cash_per_share || action.errors.ratio} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel htmlFor="action-account" value="Payout Account" />
                                <select
                                    id="action-account"
                                    className={selectClass}
                                    value={action.data.account_id}
                                    onChange={(e) => action.setData('account_id', e.target.value)}
                                >
                                    <option value="">Payout account…</option>
                                    {liquidAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                                </select>
                                <InputError message={action.errors.account_id} className="mt-1.5" />
                            </div>
                        </div>

                        <div>
                            <InputLabel value="Record Date*" />
                            <DatePicker value={action.data.record_date} onChange={(v) => action.setData('record_date', v)} className="w-full mt-1" align="auto" />
                            <InputError message={action.errors.record_date} className="mt-1.5" />
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closeAction}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={action.processing}>Record & Apply</PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* ── IPO Application Modal ────────────────────────────── */}
                <Modal show={isIpoOpen} onClose={closeIpo} maxWidth="md">
                    <form onSubmit={submitIpo} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">PRIMARY MARKET</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">Apply for IPO</h2>
                            </div>
                            <button type="button" onClick={closeIpo} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div>
                            <InputLabel htmlFor="ipo-instrument" value="IPO Scrip*" />
                            <select
                                id="ipo-instrument"
                                className={selectClass}
                                value={ipo.data.instrument_id}
                                onChange={(e) => ipo.setData('instrument_id', e.target.value)}
                            >
                                <option value="">Select scrip…</option>
                                {instruments.map((i) => <option key={i.id} value={i.id}>{i.symbol}</option>)}
                            </select>
                            <InputError message={ipo.errors.instrument_id} className="mt-1.5" />
                        </div>

                        <div>
                            <InputLabel htmlFor="ipo-amount" value="Amount Blocked (BDT)*" />
                            <TextInput
                                id="ipo-amount"
                                className="w-full mt-1"
                                placeholder="e.g. 50000"
                                type="number"
                                step="0.01"
                                value={ipo.data.amount_blocked}
                                onChange={(e) => ipo.setData('amount_blocked', e.target.value)}
                            />
                            <InputError message={ipo.errors.amount_blocked} className="mt-1.5" />
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closeIpo}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={ipo.processing}>Record Application</PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* ── IPO Allotment Modal ──────────────────────────────── */}
                <Modal show={!!allotTarget} onClose={closeAllot} maxWidth="md">
                    <form onSubmit={submitAllot} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">PRIMARY MARKET</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">Record IPO Allotment</h2>
                            </div>
                            <button type="button" onClick={closeAllot} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {allotTarget && (
                            <div className="p-3 bg-slate-50 border border-slate-200 text-xs font-mono space-y-1">
                                <p className="font-bold text-slate-900">Amount blocked: {formatCurrency(allotTarget.amount_blocked)}</p>
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <InputLabel htmlFor="allot-qty" value="Allotted Quantity*" />
                                <TextInput
                                    id="allot-qty"
                                    type="number"
                                    step="1"
                                    className="w-full mt-1 font-mono"
                                    value={allotForm.data.qty}
                                    onChange={(e) => allotForm.setData('qty', e.target.value)}
                                    placeholder="e.g. 500"
                                />
                                <InputError message={allotForm.errors.qty} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel htmlFor="offer-price" value="Offer Price (BDT)*" />
                                <TextInput
                                    id="offer-price"
                                    type="number"
                                    step="0.01"
                                    className="w-full mt-1 font-mono"
                                    value={allotForm.data.offer_price}
                                    onChange={(e) => allotForm.setData('offer_price', e.target.value)}
                                />
                                <InputError message={allotForm.errors.offer_price} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closeAllot}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={allotForm.processing}>Save Allotment</PrimaryButton>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
