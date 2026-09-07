import AppLayout from '@/Layouts/AppLayout';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import StatusPill from '@/Components/StatusPill';
import { formatCurrency, formatDisplayDate, formatNumber } from '@/lib/formatters';

interface BrokerAccount {
    id: string;
    label: string;
    broker_name: string | null;
    client_code: string | null;
    bo_id: string | null;
    fee_rate: number;
    type: string;
    is_active: boolean;
}

interface Lot {
    id: string;
    qty: number;
    unit_cost: number;
    trade_date: string;
    status: string;
}

interface Trade {
    id: string;
    side: string;
    qty: number;
    price: number;
    net_amount: number;
    executed_at: string;
}

interface Props {
    account: BrokerAccount;
    lots: Lot[];
    trades: Trade[];
    summary: { invested: number; market_value: number; unrealized: number };
}

export default function Show({ account, lots = [], trades = [], summary }: Props) {
    return (
        <AppLayout header="Brokerage Account Details">
            <Head title={`${account.label} - Brokerage Details`} />
            <div className="space-y-8">
                <div className="flex items-center justify-between font-mono text-xs pb-4 border-b border-slate-200">
                    <Link
                        href={route('investments.index')}
                        className="inline-flex items-center gap-2 font-bold text-slate-500 hover:text-slate-900 uppercase transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back to Investment Portfolio</span>
                    </Link>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-8">
                        <div className="border-2 border-slate-900 bg-white p-8 space-y-8">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-slate-200">
                                <div className="flex items-center gap-4">
                                    <div className="h-16 w-16 border-2 border-slate-900 bg-background flex items-center justify-center shrink-0">
                                        <Wallet className="h-6 w-6 text-slate-900" />
                                    </div>
                                    <div>
                                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                            {account.broker_name || 'SELF-MANAGED'}
                                        </span>
                                        <h1 className="font-serif text-3xl font-bold text-slate-900">{account.label}</h1>
                                    </div>
                                </div>
                                <div className="text-left sm:text-right font-mono">
                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Market Value</p>
                                    <h2 className="text-3xl font-bold text-slate-900 mt-1 tabular-nums">{formatCurrency(summary.market_value)}</h2>
                                </div>
                            </div>

                            <div>
                                <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block mb-4">OPEN LOTS ({lots.length})</span>
                                <div className="divide-y divide-slate-200">
                                    {lots.length > 0 ? lots.map((l) => (
                                        <div key={l.id} className="py-4 flex items-center justify-between">
                                            <div>
                                                <p className="text-xs font-bold text-slate-900">{formatNumber(l.qty)} units @ {formatNumber(l.unit_cost, 2)}</p>
                                                <p className="text-[10px] font-mono text-slate-500 mt-0.5">{formatDisplayDate(l.trade_date)} · {l.status.toUpperCase()}</p>
                                            </div>
                                            <span className="text-xs font-mono font-bold tabular-nums text-slate-900">{formatCurrency(Number(l.qty) * Number(l.unit_cost))}</span>
                                        </div>
                                    )) : (
                                        <p className="text-xs font-mono text-slate-500 py-6 text-center">No open lots in this account.</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="border-2 border-slate-900 bg-white p-8 space-y-6">
                            <div className="pb-4 border-b border-slate-200">
                                <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">AUDITED EXECUTIONS</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">Recent Activity</h3>
                            </div>
                            <div className="divide-y divide-slate-200">
                                {trades.length > 0 ? trades.map((t) => (
                                    <div key={t.id} className="py-4 flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center shrink-0">
                                                {t.side === 'SELL' ? <ArrowDownLeft className="h-4 w-4 text-emerald-800" /> : <ArrowUpRight className="h-4 w-4 text-slate-900" />}
                                            </div>
                                            <div>
                                                <p className="text-xs font-bold text-slate-900">{t.side} {formatNumber(t.qty)} @ {formatNumber(t.price, 2)}</p>
                                                <p className="text-[10px] font-mono text-slate-500 mt-0.5">{formatDisplayDate(t.executed_at)}</p>
                                            </div>
                                        </div>
                                        <span className="text-xs font-mono font-bold tabular-nums text-slate-900">{formatCurrency(t.net_amount)}</span>
                                    </div>
                                )) : (
                                    <p className="text-xs font-mono text-slate-500 py-6 text-center">No executions recorded for this account.</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-6">
                        <div className="border-2 border-slate-900 bg-white p-8 space-y-6">
                            <div className="pb-4 border-b border-slate-200">
                                <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">METADATA</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">Account Parameters</h3>
                            </div>
                            <div className="space-y-3 font-mono text-xs">
                                <div className="flex justify-between py-2 border-b border-slate-200">
                                    <span className="text-slate-500">CLIENT CODE</span>
                                    <span className="font-bold text-slate-900">{account.client_code || '—'}</span>
                                </div>
                                <div className="flex justify-between py-2 border-b border-slate-200">
                                    <span className="text-slate-500">BO ID</span>
                                    <span className="font-bold text-slate-900">{account.bo_id || '—'}</span>
                                </div>
                                <div className="flex justify-between py-2 border-b border-slate-200">
                                    <span className="text-slate-500">FEE RATE</span>
                                    <span className="font-bold text-slate-900">{(Number(account.fee_rate) * 100).toFixed(2)}%</span>
                                </div>
                                <div className="flex justify-between py-2">
                                    <span className="text-slate-500">STATUS</span>
                                    <StatusPill variant={account.is_active ? 'success' : 'neutral'}>
                                        {account.is_active ? 'ACTIVE' : 'INACTIVE'}
                                    </StatusPill>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
