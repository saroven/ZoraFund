import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm } from '@inertiajs/react';
import DatePicker from '@/Components/DatePicker';
import PrimaryButton from '@/Components/PrimaryButton';
import SelectInput from '@/Components/SelectInput';
import StatusPill from '@/Components/StatusPill';
import TextInput from '@/Components/TextInput';
import { formatCurrency, formatDisplayDate } from '@/lib/formatters';
import InvestNav from './InvestNav';
import type { LiquidAccount } from './types';

interface FixedRow { id: string; bank: string; kind: string; principal: number; rate: number; maturity_date: string; status: string }

interface Props {
    liquidAccounts: LiquidAccount[];
    fixed: FixedRow[];
}

export default function Fixed({ liquidAccounts = [], fixed = [] }: Props) {
    const fix = useForm({ account_id: '', bank: '', kind: 'FDR', principal: '', rate: '', start_date: new Date().toISOString().slice(0, 10), maturity_date: '' });

    return (
        <AppLayout header="Fixed Income">
            <Head title="Fixed Income" />
            <div className="space-y-6 font-sans">
                <InvestNav />
                <div className="pb-4 border-b border-slate-200">
                    <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">TERM DEPOSITS</span>
                    <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Fixed Income</h2>
                </div>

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
                                    <button type="button" onClick={() => { if (confirm('Settle to first liquid account?')) router.post(route('investments.fixed.mature', f.id), { account_id: liquidAccounts[0]?.id }); }} className="px-2.5 py-1 text-xs font-mono font-bold border-2 border-slate-900 bg-amber-400 text-slate-900 hover:bg-amber-300 transition-colors cursor-pointer">Mature</button>
                                )}
                            </span>
                        </div>
                    ))}
                    {fixed.length === 0 && <p className="text-xs font-mono text-slate-500 py-4 text-center">No deposits yet.</p>}
                </div>

                <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                    <div className="pb-4 border-b border-slate-200">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">NEW DEPOSIT</span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">Open Deposit</h3>
                    </div>
                    <form
                        className="space-y-3"
                        onSubmit={(e) => { e.preventDefault(); router.post(route('investments.fixed.store'), fix.data, { onSuccess: () => fix.reset() }); }}
                    >
                        <div className="grid grid-cols-2 gap-3">
                            <TextInput className="w-full" placeholder="Bank*" value={fix.data.bank} onChange={(e) => fix.setData('bank', e.target.value)} />
                            <SelectInput value={fix.data.kind} onChange={(e) => fix.setData('kind', e.target.value)}>
                                <option>FDR</option><option>DPS</option><option>Sanchayapatra</option><option>GSEC</option>
                            </SelectInput>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <TextInput className="w-full" placeholder="Principal*" type="number" value={fix.data.principal} onChange={(e) => fix.setData('principal', e.target.value)} />
                            <TextInput className="w-full" placeholder="Rate %*" type="number" value={fix.data.rate} onChange={(e) => fix.setData('rate', e.target.value)} />
                            <SelectInput value={fix.data.account_id} onChange={(e) => fix.setData('account_id', e.target.value)}>
                                <option value="">From acct…</option>
                                {liquidAccounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                            </SelectInput>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <DatePicker value={fix.data.start_date} onChange={(v) => fix.setData('start_date', v)} className="w-full" />
                            <DatePicker value={fix.data.maturity_date} onChange={(v) => fix.setData('maturity_date', v)} placeholder="Maturity" className="w-full" />
                        </div>
                        <PrimaryButton disabled={fix.processing}>Open Deposit</PrimaryButton>
                    </form>
                </div>
            </div>
        </AppLayout>
    );
}
