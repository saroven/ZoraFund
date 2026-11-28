import { Popover, PopoverButton, PopoverPanel, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { Info } from 'lucide-react';

interface CurrencyTooltipProps {
    bdtAmount: string;
    lakhsAmount: string;
    label?: string;
    dark?: boolean;
}

export default function CurrencyTooltip({
    bdtAmount,
    lakhsAmount,
    label = 'Notation Breakdown',
    dark = false,
}: CurrencyTooltipProps) {
    return (
        <Popover className="relative inline-block">
            {({ open }) => (
                <>
                    <PopoverButton
                        className={`inline-flex items-center gap-1 p-0.5 rounded-xs transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 ${
                            dark
                                ? 'text-emerald-300 hover:text-white focus-visible:outline-emerald-400'
                                : 'text-slate-600 hover:text-slate-900 focus-visible:outline-slate-900'
                        }`}
                        aria-label={`View currency details for ${bdtAmount}`}
                    >
                        <span className={`text-xs font-mono border-b border-dotted ${dark ? 'border-emerald-400/70' : 'border-slate-400'}`}>
                            {lakhsAmount}
                        </span>
                        <Info className={`h-3 w-3 ${dark ? 'text-emerald-300' : 'text-slate-500'}`} />
                    </PopoverButton>

                    <Transition
                        as={Fragment}
                        enter="transition ease-out duration-150"
                        enterFrom="opacity-0 -translate-y-1"
                        enterTo="opacity-100 translate-y-0"
                        leave="transition ease-in duration-100"
                        leaveFrom="opacity-100 translate-y-0"
                        leaveTo="opacity-0 -translate-y-1"
                    >
                        <PopoverPanel className="absolute z-50 top-full mt-2 right-0 w-52 max-w-[calc(100vw-2rem)] p-3 bg-slate-900 text-white rounded-xs shadow-xl border border-slate-700 text-xs font-mono">
                            <div className="space-y-1.5">
                                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                                    {label}
                                </span>
                                <div className="flex justify-between items-center text-slate-200">
                                    <span>Full BDT:</span>
                                    <strong className="text-white tabular-nums">{bdtAmount}</strong>
                                </div>
                                <div className="flex justify-between items-center text-emerald-400 font-bold">
                                    <span>Lakhs:</span>
                                    <span className="tabular-nums">{lakhsAmount}</span>
                                </div>
                                <div className="border-t border-slate-800 pt-1 text-[10px] text-slate-400 leading-tight">
                                    <span>Standard ৳ BDT Ledger (1 Lakh = ৳ 1,00,000)</span>
                                </div>
                            </div>
                        </PopoverPanel>
                    </Transition>
                </>
            )}
        </Popover>
    );
}
