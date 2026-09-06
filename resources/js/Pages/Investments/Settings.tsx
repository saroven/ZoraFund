import AppLayout from '@/Layouts/AppLayout';
import { Head, router, useForm } from '@inertiajs/react';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import InvestNav from './InvestNav';
import type { MarketConfig } from './types';

interface Props {
    marketConfig: MarketConfig;
}

export default function Settings({ marketConfig }: Props) {
    const cfg = useForm({
        ait_rate: String(marketConfig?.ait_rate ?? 0.0005),
        laga_rate: String(marketConfig?.laga_rate ?? 0.00025),
        laga_block_rate: String(marketConfig?.laga_block_rate ?? 0.000125),
        bond_fee_flat: String(marketConfig?.bond_fee_flat ?? 50),
    });

    return (
        <AppLayout header="Investment Settings">
            <Head title="Investment Settings" />
            <div className="space-y-6 font-sans">
                <InvestNav />
                <div className="pb-4 border-b border-slate-200">
                    <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">STATUTORY RATES</span>
                    <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Market Rates</h2>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">AIT (NBR)</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{(Number(marketConfig?.ait_rate ?? 0) * 100).toFixed(3)}%</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Per side</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">LAGA (DSE)</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{(Number(marketConfig?.laga_rate ?? 0) * 100).toFixed(3)}%</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Per side</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">BLOCK LAGA</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">{(Number(marketConfig?.laga_block_rate ?? 0) * 100).toFixed(4)}%</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Trades ≥50L</span>
                    </div>
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">BOND FEE</span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">৳{marketConfig?.bond_fee_flat ?? 50}</p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">Flat per trade</span>
                    </div>
                </div>

                <div className="border-2 border-slate-900 bg-white p-8 space-y-4">
                    <div className="pb-4 border-b border-slate-200">
                        <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">BSEC · NBR · DSE</span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900">AIT + Laga</h3>
                    </div>
                    <form
                        className="space-y-3"
                        onSubmit={(e) => { e.preventDefault(); router.patch(route('investments.config.update'), { ait_rate: Number(cfg.data.ait_rate), laga_rate: Number(cfg.data.laga_rate), laga_block_rate: Number(cfg.data.laga_block_rate), bond_fee_flat: Number(cfg.data.bond_fee_flat) }); }}
                    >
                        <div className="grid grid-cols-2 gap-3">
                            <div><InputLabel value="AIT rate" /><TextInput className="w-full mt-1 font-mono" type="number" step="0.0001" value={cfg.data.ait_rate} onChange={(e) => cfg.setData('ait_rate', e.target.value)} /></div>
                            <div><InputLabel value="Laga rate" /><TextInput className="w-full mt-1 font-mono" type="number" step="0.0001" value={cfg.data.laga_rate} onChange={(e) => cfg.setData('laga_rate', e.target.value)} /></div>
                            <div><InputLabel value="Block laga" /><TextInput className="w-full mt-1 font-mono" type="number" step="0.0001" value={cfg.data.laga_block_rate} onChange={(e) => cfg.setData('laga_block_rate', e.target.value)} /></div>
                            <div><InputLabel value="Bond flat (Tk)" /><TextInput className="w-full mt-1 font-mono" type="number" value={cfg.data.bond_fee_flat} onChange={(e) => cfg.setData('bond_fee_flat', e.target.value)} /></div>
                        </div>
                        <PrimaryButton disabled={cfg.processing}>Save Rates</PrimaryButton>
                    </form>
                    <p className="text-[11px] font-mono text-slate-500">Change here when BSEC/NBR revises rates — no code deploy needed.</p>
                </div>
            </div>
        </AppLayout>
    );
}
