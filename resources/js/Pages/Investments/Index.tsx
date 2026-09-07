import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { Wallet, ArrowUpRight, X } from 'lucide-react';
import { useState } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import { AllocationDonut } from './charts';
import InvestNav from './InvestNav';
import { formatCurrency, formatPercentage } from '@/lib/formatters';
import type { BrokerAccount, Summary } from './types';

interface Props {
    accounts: BrokerAccount[];
    summary: Summary;
    allocation: Record<string, number>;
    cgt: { exempt_limit: number; realized_ytd: number; taxable: number };
}

export default function Index({ accounts = [], summary, allocation = {}, cgt }: Props) {
    const [isAcctOpen, setIsAcctOpen] = useState(false);
    const identity = accounts[0] ?? null;

    const acct = useForm({ label: '', broker_name: '', client_code: '', bo_id: '', fee_rate: 0.004 as number });
    const closeAcct = () => { setIsAcctOpen(false); acct.reset(); acct.clearErrors(); };

    return (
        <AppLayout header="Investment Portfolio">
            <Head title="Investment Portfolio" />
            <div className="space-y-6 font-sans">
                <InvestNav />
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">WEALTH ALLOCATION</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Investment Portfolio</h2>
                    </div>
                    {!identity && (
                        <PrimaryButton onClick={() => setIsAcctOpen(true)} className="w-full sm:w-auto justify-center">
                            <Wallet className="h-4 w-4 mr-1" /><span>Set Up Brokerage Identity</span>
                        </PrimaryButton>
                    )}
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">INVESTED CAPITAL</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{formatCurrency(summary?.invested ?? 0)}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">{identity ? identity.label : 'No identity set'}</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">MARKET VALUE</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{formatCurrency(summary?.market_value ?? 0)}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">At latest prices</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">UNREALIZED P/L</span>
                        <p className={`font-mono text-xl sm:text-3xl font-bold tabular-nums truncate ${(summary?.unrealized ?? 0) >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                            {(summary?.unrealized ?? 0) >= 0 ? '+' : ''}{formatCurrency(summary?.unrealized ?? 0)}
                        </p>
                        <span className={`text-[10px] sm:text-xs font-mono font-bold block truncate ${(summary?.roi_pct ?? 0) >= 0 ? 'text-emerald-800' : 'text-rose-700'}`}>
                            {formatPercentage(summary?.roi_pct ?? 0)} ROI · {formatPercentage(summary?.xirr_pct ?? 0)} XIRR
                        </span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">REALIZED + INCOME</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{formatCurrency((summary?.realized ?? 0) + (summary?.income ?? 0))}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Total gain {formatCurrency(summary?.total_gain ?? 0)}</span>
                    </div>
                </div>

                <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                    <div className="pb-4 border-b border-slate-200 flex items-center justify-between">
                        <div>
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">BROKERAGE IDENTITY</span>
                            <h3 className="font-serif text-2xl font-bold text-slate-900">
                                {identity ? identity.label : 'Not set up'}
                            </h3>
                        </div>
                        {identity && (
                            <div className="flex gap-2">
                                <Link
                                    href={route('investments.show', identity.id)}
                                    className="text-slate-900 font-bold hover:underline inline-flex items-center gap-1 font-mono text-xs"
                                >
                                    <span>Inspect</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => {
                                        acct.setData({
                                            label: identity.label,
                                            broker_name: identity.broker_name || '',
                                            client_code: identity.client_code || '',
                                            bo_id: identity.bo_id || '',
                                            fee_rate: Number(identity.fee_rate) || 0.004,
                                        });
                                        acct.clearErrors();
                                        setIsAcctOpen(true);
                                    }}
                                    className="px-3 py-1.5 h-9 text-xs font-mono font-bold border-2 border-slate-900 bg-white text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                                >
                                    Edit
                                </button>
                            </div>
                        )}
                    </div>
                    {identity ? (
                        <p className="text-[11px] font-mono text-slate-500 uppercase tracking-widest">
                            {[identity.broker_name, identity.client_code, identity.bo_id].filter(Boolean).join(' · ') || 'SELF-MANAGED'}
                            {' · COMMISSION '}{(Number(identity.fee_rate) * 100).toFixed(2)}%
                        </p>
                    ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <p className="text-xs font-mono text-slate-500">Set up your brokerage identity once to start recording trades.</p>
                            <PrimaryButton onClick={() => setIsAcctOpen(true)}>
                                <Wallet className="h-4 w-4 mr-1" /><span>Set Up</span>
                            </PrimaryButton>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                        <div className="pb-4 border-b border-slate-200">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">DISTRIBUTION</span>
                            <h3 className="font-serif text-2xl font-bold text-slate-900">Allocation by Market</h3>
                        </div>
                        <AllocationDonut data={Object.entries(allocation).map(([name, value]) => ({ name, value }))} />
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                        <div className="pb-4 border-b border-slate-200">
                            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">NBR · 50L EXEMPT</span>
                            <h3 className="font-serif text-2xl font-bold text-slate-900">Capital Gains Tax</h3>
                        </div>
                        <div className="space-y-3 font-mono text-xs">
                            <div className="flex justify-between py-2 border-b border-slate-200">
                                <span className="text-slate-500">REALIZED YTD</span>
                                <span className="font-bold text-slate-900 tabular-nums">{formatCurrency(cgt?.realized_ytd ?? 0)}</span>
                            </div>
                            <div className="flex justify-between py-2 border-b border-slate-200">
                                <span className="text-slate-500">TAXABLE ABOVE 50L</span>
                                <span className="font-bold text-slate-900 tabular-nums">{formatCurrency(cgt?.taxable ?? 0)}</span>
                            </div>
                        </div>
                        <div className="flex items-center justify-between pt-2">
                            <a href={route('investments.export')} className="text-xs font-mono font-bold text-slate-500 hover:text-slate-900 hover:underline">Download CSV →</a>
                            <a href={route('investments.tax-statement')} target="_blank" rel="noreferrer" className="text-xs font-mono font-bold text-slate-900 border border-slate-900 px-3 py-1.5 hover:bg-slate-900 hover:text-white transition-colors">Print Tax Statement (PDF) →</a>
                        </div>
                    </div>
                </div>

                <Modal show={isAcctOpen} onClose={closeAcct} maxWidth="2xl">
                    <form onSubmit={(e) => { e.preventDefault(); acct.post(route('investments.accounts.store'), { onSuccess: () => closeAcct() }); }} className="p-8 space-y-6 bg-white">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">BROKERAGE IDENTITY</span>
                                <h2 className="font-serif text-2xl font-bold text-slate-900">{identity ? 'Edit Brokerage Identity' : 'Set Up Brokerage Identity'}</h2>
                            </div>
                            <button type="button" onClick={closeAcct} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>
                        <div>
                            <InputLabel htmlFor="acct-label" value="Label*" />
                            <TextInput id="acct-label" className="w-full mt-1" value={acct.data.label} onChange={(e) => acct.setData('label', e.target.value)} />
                            <InputError message={acct.errors.label} className="mt-1.5" />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            <div>
                                <InputLabel htmlFor="acct-broker" value="Broker" />
                                <TextInput id="acct-broker" className="w-full mt-1" value={acct.data.broker_name} onChange={(e) => acct.setData('broker_name', e.target.value)} />
                            </div>
                            <div>
                                <InputLabel htmlFor="acct-client" value="Client Code" />
                                <TextInput id="acct-client" className="w-full mt-1 font-mono" value={acct.data.client_code} onChange={(e) => acct.setData('client_code', e.target.value)} />
                            </div>
                        </div>
                        <div>
                            <InputLabel htmlFor="acct-bo" value="BO ID (16-digit)" />
                            <TextInput id="acct-bo" className="w-full mt-1 font-mono" value={acct.data.bo_id} onChange={(e) => acct.setData('bo_id', e.target.value)} />
                            <InputError message={acct.errors.bo_id} className="mt-1.5" />
                        </div>
                        <div>
                            <InputLabel htmlFor="acct-fee" value="Brokerage Commission %*" />
                            <TextInput
                                id="acct-fee" type="number" step="0.01" min="0" max="2" className="w-full mt-1 font-mono"
                                value={String((Number(acct.data.fee_rate) || 0) * 100)}
                                onChange={(e) => acct.setData('fee_rate', (Number(e.target.value) || 0) / 100)}
                            />
                            <InputError message={acct.errors.fee_rate} className="mt-1.5" />
                            <p className="text-[11px] font-mono text-slate-500 mt-1.5">Your broker's rate (usually 0.25–0.50). AIT 0.05% + laga 0.025% auto-applied.</p>
                        </div>
                        <div className="flex justify-end gap-2">
                            <SecondaryButton type="button" onClick={closeAcct}>Cancel</SecondaryButton>
                            <PrimaryButton disabled={acct.processing}>Save Account</PrimaryButton>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
