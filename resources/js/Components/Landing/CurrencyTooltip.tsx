import { Popover, PopoverButton, PopoverPanel, Transition } from '@headlessui/react';
import { Fragment } from 'react';
import { Info } from 'lucide-react';

interface CurrencyTooltipProps {
    bdtAmount: string;
    lakhsAmount: string;
    usdEquivalent?: string;
    label?: string;
}

export default function CurrencyTooltip({
    bdtAmount,
    lakhsAmount,
    usdEquivalent = '≈ $20,850 USD',
    label = 'Currency Breakdown',
}: CurrencyTooltipProps) {
    return (
        <Popover className="relative inline-block">
            {({ open }) => (
                <>
                    <PopoverButton
                        className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 p-0.5 rounded-xs transition-colors cursor-pointer"
                        aria-label={`View currency details for ${bdtAmount}`}
                    >
                        <span className="text-xs font-mono border-b border-dotted border-slate-400">
                            {lakhsAmount}
                        </span>
                        <Info className="h-3 w-3 text-slate-400" />
                    </PopoverButton>

                    <Transition
                        as={Fragment}
                        enter="transition ease-out duration-150"
                        enterFrom="opacity-0 translate-y-1"
                        enterTo="opacity-100 translate-y-0"
                        leave="transition ease-in duration-100"
                        leaveFrom="opacity-100 translate-y-0"
                        leaveTo="opacity-0 translate-y-1"
                    >
                        <PopoverPanel className="absolute z-50 bottom-full mb-2 right-0 sm:right-auto sm:left-1/2 sm:-translate-x-1/2 w-56 p-3 bg-slate-900 text-white rounded-xs shadow-xl border border-slate-700 text-xs font-mono">
                            <div className="space-y-1.5">
                                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-bold block">
                                    {label}
                                </span>
                                <div className="flex justify-between items-center text-slate-200">
                                    <span>Full BDT:</span>
                                    <strong className="text-white">{bdtAmount}</strong>
                                </div>
                                <div className="flex justify-between items-center text-emerald-400 font-bold">
                                    <span>Lakhs:</span>
                                    <span>{lakhsAmount}</span>
                                </div>
                                <div className="flex justify-between items-center text-slate-400 border-t border-slate-800 pt-1 text-[11px]">
                                    <span>USD (Est.):</span>
                                    <span>{usdEquivalent}</span>
                                </div>
                                <span className="text-[9px] text-slate-400 block pt-0.5 text-right italic">
                                    Multi-currency live FX in app
                                </span>
                            </div>
                        </PopoverPanel>
                    </Transition>
                </>
            )}
        </Popover>
    );
}
