import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { CheckCheck, Plus, X } from 'lucide-react';
import DatePicker from '@/Components/DatePicker';
import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import Modal from '@/Components/Modal';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import StatusPill from '@/Components/StatusPill';
import TextInput from '@/Components/TextInput';
import { formatCurrency, formatDisplayDate } from '@/lib/formatters';
import InvestNav from './InvestNav';
import type { LiquidAccount } from './types';

const selectClass = 'w-full mt-1 border border-slate-300 bg-background px-3.5 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-slate-900 outline-none';

interface FixedRow { id: string; bank: string; kind: string; principal: number; rate: number; maturity_date: string; status: string }

interface Props {
    liquidAccounts: LiquidAccount[];
    fixed: FixedRow[];
}

export default function Fixed({ liquidAccounts = [], fixed = [] }: Props) {

    // ── Open Deposit modal ───────────────────────────────────────────────
    const [isDepositOpen, setIsDepositOpen] = useState(false);
    const fix = useForm({ account_id: '', bank: '', kind: 'FDR', principal: '', rate: '', start_date: new Date().toISOString().slice(0, 10), maturity_date: '' });

    function closeDeposit() { setIsDepositOpen(false); fix.reset(); fix.clearErrors(); }
    function submitDeposit(e: React.FormEvent) {
        e.preventDefault();
        router.post(route('investments.fixed.store'), fix.data, { onSuccess: closeDeposit });
    }

    // ── Maturity modal ───────────────────────────────────────────────────
    const [matureTarget, setMatureTarget] = useState<FixedRow | null>(null);
    const matureForm = useForm({ account_id: '' });

    const closeMature = () => { setMatureTarget(null); matureForm.reset(); matureForm.clearErrors(); };
    const submitMature = (e: React.FormEvent) => {
        e.preventDefault();
        if (!matureTarget) return;
        matureForm.post(route('investments.fixed.mature', matureTarget.id), { onSuccess: closeMature });
    };

    return (
        <AppLayout header="Fixed Income">
            <Head title="Fixed Income" />
            <div className="space-y-6 font-sans">
                <InvestNav />

                {/* ── Page Header ─────────────────────────────────────── */}
                <div className="pb-4 border-b border-slate-200 flex items-end justify-between gap-4">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">TERM DEPOSITS</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Fixed Income</h2>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsDepositOpen(true)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 h-9 text-xs font-mono font-bold border-2 border-slate-900 bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    >
                        <Plus className="h-3.5 w-3.5" /><span>Open Deposit</span>
                    </button>
                </div>

                {/* ── Summary Tiles ────────────────────────────────────── */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">OPEN DEPOSITS</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{fixed.filter((f) => f.status === 'open').length}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Of {fixed.length} total</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">PRINCIPAL LOCKED</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{formatCurrency(fixed.filter((f) => f.status === 'open').reduce((s, f) => s + Number(f.principal || 0), 0))}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Earning interest</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">MATURED</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{fixed.filter((f) => f.status !== 'open').length}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Settled to liquid</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">BEST RATE</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{fixed.length ? `${Math.max(...fixed.map((f) => Number(f.rate || 0))).toFixed(2)}%` : '—'}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Across deposits</span>
                    </div>
                </div>

                {/* ── Deposits List ────────────────────────────────────── */}
                <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                    <div className="pb-4 border-b border-slate-200">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">FDR · DPS · SANCHAYAPATRA · GSEC</span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">Deposits ({fixed.length})</h3>
                    </div>
                    {fixed.map((f) => (
                        <div key={f.id} className="flex items-center justify-between font-mono text-xs py-2 border-b border-slate-100">
                            <div>
                                <span className="font-bold text-slate-900">{f.bank} {f.kind} · {formatCurrency(f.principal)} @ {f.rate}%</span>
                                <span className="text-[10px] text-slate-500 block mt-0.5">Matures {formatDisplayDate(f.maturity_date)}</span>
                            </div>
                            <span className="flex items-center gap-2">
                                <StatusPill variant={f.status === 'open' ? 'info' : 'neutral'}>{f.status.toUpperCase()}</StatusPill>
                                {f.status === 'open' && (
                                    <button
                                        type="button"
                                        onClick={() => { setMatureTarget(f); matureForm.setData('account_id', liquidAccounts[0]?.id || ''); matureForm.clearErrors(); }}
                                        className="px-3 py-1 text-xs font-mono font-bold text-slate-700 hover:text-slate-900 border border-slate-300 hover:border-slate-900 transition-colors inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <CheckCheck className="h-3 w-3" />
                                        <span>Mature</span>
                                    </button>
                                )}
                            </span>
                        </div>
                    ))}
                    {fixed.length === 0 && <p className="text-xs font-mono text-slate-500 py-4 text-center">No deposits yet.</p>}
                </div>

                {/* ── Open Deposit Modal ───────────────────────────────── */}
                <Modal show={isDepositOpen} onClose={closeDeposit} maxWidth="lg">
                    <form onSubmit={submitDeposit} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">TERM DEPOSITS</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">Open New Deposit</h2>
                            </div>
                            <button type="button" onClick={closeDeposit} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <InputLabel htmlFor="dep-bank" value="Bank / Institution*" />
                                <TextInput
                                    id="dep-bank"
                                    className="w-full mt-1"
                                    placeholder="e.g. Dutch-Bangla Bank"
                                    value={fix.data.bank}
                                    onChange={(e) => fix.setData('bank', e.target.value)}
                                />
                                <InputError message={fix.errors.bank} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel htmlFor="dep-kind" value="Deposit Type*" />
                                <select
                                    id="dep-kind"
                                    className={selectClass}
                                    value={fix.data.kind}
                                    onChange={(e) => fix.setData('kind', e.target.value)}
                                >
                                    <option>FDR</option>
                                    <option>DPS</option>
                                    <option>Sanchayapatra</option>
                                    <option>GSEC</option>
                                </select>
                                <InputError message={fix.errors.kind} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            <div>
                                <InputLabel htmlFor="dep-principal" value="Principal (BDT)*" />
                                <TextInput
                                    id="dep-principal"
                                    className="w-full mt-1"
                                    placeholder="e.g. 500000"
                                    type="number"
                                    step="0.01"
                                    value={fix.data.principal}
                                    onChange={(e) => fix.setData('principal', e.target.value)}
                                />
                                <InputError message={fix.errors.principal} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel htmlFor="dep-rate" value="Interest Rate (%)*" />
                                <TextInput
                                    id="dep-rate"
                                    className="w-full mt-1"
                                    placeholder="e.g. 8.50"
                                    type="number"
                                    step="0.01"
                                    value={fix.data.rate}
                                    onChange={(e) => fix.setData('rate', e.target.value)}
                                />
                                <InputError message={fix.errors.rate} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel htmlFor="dep-account" value="Source Account*" />
                                <select
                                    id="dep-account"
                                    className={selectClass}
                                    value={fix.data.account_id}
                                    onChange={(e) => fix.setData('account_id', e.target.value)}
                                >
                                    <option value="">Select account…</option>
                                    {liquidAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                                </select>
                                <InputError message={fix.errors.account_id} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <InputLabel value="Start Date*" />
                                <DatePicker value={fix.data.start_date} onChange={(v) => fix.setData('start_date', v)} className="w-full mt-1" align="auto" />
                                <InputError message={fix.errors.start_date} className="mt-1.5" />
                            </div>
                            <div>
                                <InputLabel value="Maturity Date*" />
                                <DatePicker value={fix.data.maturity_date} onChange={(v) => fix.setData('maturity_date', v)} placeholder="Maturity date" className="w-full mt-1" align="auto" />
                                <InputError message={fix.errors.maturity_date} className="mt-1.5" />
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closeDeposit}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={fix.processing}>Open Deposit</PrimaryButton>
                        </div>
                    </form>
                </Modal>

                {/* ── Maturity Modal ───────────────────────────────────── */}
                <Modal show={!!matureTarget} onClose={closeMature} maxWidth="md">
                    <form onSubmit={submitMature} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">TERM DEPOSIT MATURITY</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">Settle Matured Deposit</h2>
                            </div>
                            <button type="button" onClick={closeMature} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {matureTarget && (
                            <div className="p-3 bg-slate-50 border border-slate-200 text-xs font-mono space-y-1">
                                <p className="font-bold text-slate-900">{matureTarget.bank} ({matureTarget.kind})</p>
                                <p className="text-slate-600">Principal: {formatCurrency(matureTarget.principal)} @ {matureTarget.rate}%</p>
                            </div>
                        )}

                        <div>
                            <InputLabel htmlFor="settle-account" value="Destination Liquid Account*" />
                            <select
                                id="settle-account"
                                className={selectClass}
                                value={matureForm.data.account_id}
                                onChange={(e) => matureForm.setData('account_id', e.target.value)}
                            >
                                <option value="">Select liquid account…</option>
                                {liquidAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                            </select>
                            <InputError message={matureForm.errors.account_id} className="mt-1.5" />
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closeMature}>Cancel</SecondaryButton>
                            <PrimaryButton type="submit" disabled={matureForm.processing}>Confirm Settlement</PrimaryButton>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
