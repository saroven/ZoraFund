import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm } from '@inertiajs/react';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import StatusPill from '@/Components/StatusPill';
import InvestNav from './InvestNav';
import type { BrokerAccount, LiquidAccount } from './types';

interface Props {
    accounts: BrokerAccount[];
    liquidAccounts: LiquidAccount[];
}

export default function Import({ accounts = [], liquidAccounts = [] }: Props) {
    const identity = accounts[0] ?? null;
    const imp = useForm({ csv: '' });
    const sms = useForm({ text: '' });

    const parsedRows = imp.data.csv
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l, index) => {
            const [symbol, side, qty, price, executed_at] = l.split(',').map((s) => (s || '').trim());
            const valid = Boolean(symbol && side && qty && price && !isNaN(Number(qty)) && !isNaN(Number(price)));
            return {
                id: index,
                symbol: (symbol || '').toUpperCase(),
                side: (side || 'BUY').toUpperCase(),
                qty,
                price,
                executed_at: executed_at || new Date().toISOString().slice(0, 10),
                valid,
            };
        });

    return (
        <AppLayout header="Import Trades">
            <Head title="Import Trades" />
            <div className="space-y-6 font-sans">
                <InvestNav />
                <div className="pb-4 border-b border-slate-200">
                    <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">BULK ENTRY</span>
                    <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">CSV + CDBL Import</h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                    {[
                        { n: '01', t: 'PASTE ROWS', d: 'Contract-note lines as SYMBOL,SIDE,QTY,PRICE,DATE.' },
                        { n: '02', t: 'PARSE CDBL SMS', d: 'Daily debit/credit alerts convert to rows automatically.' },
                        { n: '03', t: 'IMPORT', d: 'Duplicates skipped by reference hash. Nothing double-counts.' },
                    ].map((s) => (
                        <div key={s.n} className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                            <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block">STEP {s.n}</span>
                            <p className="font-mono text-lg font-bold text-slate-900">{s.t}</p>
                            <span className="text-[11px] font-mono text-slate-500 block">{s.d}</span>
                        </div>
                    ))}
                </div>

                <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                    <div className="pb-4 border-b border-slate-200">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">CONTRACT NOTE · PORTFOLIO EXPORT</span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">Paste Rows</h3>
                    </div>
                    <textarea
                        className="w-full border-2 border-slate-900 bg-white p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-slate-900" rows={5}
                        placeholder={'SYMBOL,SIDE,QTY,PRICE,DATE (one per line)\nGP,BUY,100,50,2026-01-05'}
                        value={imp.data.csv} onChange={(e) => imp.setData('csv', e.target.value)}
                    />
                    <textarea
                        className="w-full border-2 border-slate-900 bg-white p-3 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-slate-900" rows={2}
                        placeholder="Paste CDBL SMS: GP 100 Cr; SQURPHARMA 50 Dr"
                        value={sms.data.text} onChange={(e) => sms.setData('text', e.target.value)}
                    />
                    <div className="flex gap-2">
                        <SecondaryButton
                            type="button"
                            onClick={() => {
                                const out: string[] = [];
                                sms.data.text.split(/[;\n]+/).forEach((part) => {
                                    const m = part.trim().match(/([A-Z][A-Z0-9]{2,})\s+([0-9.]+)\s+(Cr|Dr)/i);
                                    if (m) out.push(`${m[1].toUpperCase()},${m[3].toLowerCase() === 'cr' ? 'BUY' : 'SELL'},${m[2]},0,${new Date().toISOString().slice(0, 10)}`);
                                });
                                imp.setData('csv', (imp.data.csv ? imp.data.csv + '\n' : '') + out.join('\n'));
                            }}
                        >
                            Parse SMS →
                        </SecondaryButton>
                        <PrimaryButton
                            type="button"
                            disabled={parsedRows.length === 0}
                            onClick={() => {
                                const rows = parsedRows
                                    .filter((r) => r.valid)
                                    .map(({ symbol, side, qty, price, executed_at }) => ({ symbol, side, qty, price, executed_at }));
                                router.post(route('investments.import.store'), {
                                    brokerage_account_id: identity?.id, account_id: liquidAccounts[0]?.id, rows,
                                });
                            }}
                        >
                            Import {parsedRows.filter((r) => r.valid).length} Parsed Rows
                        </PrimaryButton>
                    </div>

                    {parsedRows.length > 0 && (
                        <div className="mt-4 pt-4 border-t-2 border-slate-900 space-y-2 font-mono text-xs">
                            <span className="font-bold text-slate-900 uppercase tracking-widest block text-[11px]">PARSE PREVIEW ({parsedRows.length} ROWS)</span>
                            <div className="border border-slate-300 divide-y divide-slate-200 overflow-x-auto">
                                {parsedRows.map((r) => (
                                    <div key={r.id} className="flex items-center justify-between p-2 hover:bg-slate-50 gap-4">
                                        <div className="flex items-center gap-3">
                                            <span className="font-bold text-slate-900 w-24 truncate">{r.symbol || '—'}</span>
                                            <StatusPill variant={r.side === 'BUY' ? 'info' : 'success'}>{r.side}</StatusPill>
                                            <span className="text-slate-700">{r.qty} units @ {r.price} BDT</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span className="text-slate-500 text-[10px]">{r.executed_at}</span>
                                            <StatusPill variant={r.valid ? 'success' : 'danger'}>{r.valid ? 'VALID' : 'INVALID'}</StatusPill>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                    <p className="text-[11px] font-mono text-slate-500">Duplicates skipped by reference hash. Set prices for SMS rows before import (0 = placeholder).</p>
                </div>
            </div>
        </AppLayout>
    );
}
