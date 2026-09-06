import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm } from '@inertiajs/react';
import DatePicker from '@/Components/DatePicker';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { formatCurrency, formatDisplayDate } from '@/lib/formatters';
import InvestNav from './InvestNav';
import type { BrokerAccount, Instrument, LiquidAccount } from './types';
import { selectClass } from './types';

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
    const action = useForm({ instrument_id: '', type: 'cash_dividend', ratio: '', cash_per_share: '', record_date: new Date().toISOString().slice(0, 10), account_id: '', brokerage_account_id: '', tds_rate: '0' });
    const ipo = useForm({ instrument_id: '', amount_blocked: '' });

    const incomeTotal = payouts.reduce((s, p) => s + Number(p.net || 0), 0);

    return (
        <AppLayout header="Income & IPO">
            <Head title="Income & IPO" />
            <div className="space-y-6 font-sans">
                <InvestNav />
                <div className="pb-4 border-b border-slate-200">
                    <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">CORPORATE YIELD</span>
                    <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Income & IPO</h2>
                </div>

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

                <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                    <div className="pb-4 border-b border-slate-200">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">DIVIDENDS / BONUS / SPLITS</span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">Corporate Actions</h3>
                    </div>
                    {actions.slice(0, 10).map((a) => (
                        <div key={a.id} className="flex justify-between font-mono text-xs py-1 border-b border-slate-100">
                            <span className="font-bold">{a.type}</span>
                            <span className="text-slate-500">{formatDisplayDate(a.record_date)} · {a.status.toUpperCase()}</span>
                        </div>
                    ))}
                    <form
                        className="space-y-3"
                        onSubmit={(e) => { e.preventDefault(); router.post(route('investments.actions.store'), { ...action.data, brokerage_account_id: action.data.brokerage_account_id || identity?.id }, { onSuccess: () => action.reset() }); }}
                    >
                        <select className={`${selectClass} w-full`} value={action.data.instrument_id} onChange={(e) => action.setData('instrument_id', e.target.value)}>
                            <option value="">Instrument…</option>
                            {instruments.map((i) => <option key={i.id} value={i.id}>{i.symbol}</option>)}
                        </select>
                        <div className="grid grid-cols-2 gap-3">
                            <select className={selectClass} value={action.data.type} onChange={(e) => action.setData('type', e.target.value)}>
                                <option value="cash_dividend">Cash dividend</option>
                                <option value="stock">Stock / bonus</option>
                                <option value="split">Split</option>
                                <option value="right">Right</option>
                            </select>
                            <TextInput className="w-full" placeholder="Cash/share or ratio" value={action.data.cash_per_share || action.data.ratio} onChange={(e) => {
                                if (action.data.type === 'cash_dividend') action.setData('cash_per_share', e.target.value);
                                else action.setData('ratio', e.target.value);
                            }} />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <select className={selectClass} value={action.data.account_id} onChange={(e) => action.setData('account_id', e.target.value)}>
                                <option value="">Payout account…</option>
                                {liquidAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                            </select>
                            <DatePicker value={action.data.record_date} onChange={(v) => action.setData('record_date', v)} className="w-full" />
                        </div>
                        <PrimaryButton disabled={action.processing}>Record + Apply</PrimaryButton>
                    </form>
                </div>

                <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                    <div className="pb-4 border-b border-slate-200">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">PRIMARY MARKET</span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">IPO Applications</h3>
                    </div>
                    <form
                        className="space-y-3"
                        onSubmit={(e) => { e.preventDefault(); router.post(route('investments.ipos.store'), { ...ipo.data, brokerage_account_id: identity?.id }, { onSuccess: () => ipo.reset() }); }}
                    >
                        <div className="grid grid-cols-2 gap-3">
                            <select className={selectClass} value={ipo.data.instrument_id} onChange={(e) => ipo.setData('instrument_id', e.target.value)}>
                                <option value="">IPO scrip…</option>
                                {instruments.map((i) => <option key={i.id} value={i.id}>{i.symbol}</option>)}
                            </select>
                            <TextInput className="w-full" placeholder="Amount blocked" type="number" value={ipo.data.amount_blocked} onChange={(e) => ipo.setData('amount_blocked', e.target.value)} />
                        </div>
                        <PrimaryButton disabled={ipo.processing}>Record Application</PrimaryButton>
                    </form>
                    {ipos.map((o) => (
                        <div key={o.id} className="flex items-center justify-between font-mono text-xs py-1 border-b border-slate-100">
                            <span className="font-bold">{formatCurrency(o.amount_blocked)} · {o.status.toUpperCase()}</span>
                            <span className="flex gap-1">
                                <button type="button" onClick={() => { const q = prompt('Allotted qty?'); const p = prompt('Offer price?'); if (q && p) router.post(route('investments.ipos.allot', o.id), { qty: q, offer_price: p }); }} className="px-2 py-0.5 border border-slate-300 hover:border-slate-900 cursor-pointer">Allot</button>
                                <button type="button" onClick={() => router.post(route('investments.ipos.refund', o.id))} className="px-2 py-0.5 border border-slate-300 hover:border-slate-900 cursor-pointer">Refund</button>
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
