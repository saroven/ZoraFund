import { ArrowDownRight, ArrowUpRight, PiggyBank, Sparkles } from 'lucide-react';
import { MotionReveal } from '@/Components/Motion/MotionPrimitives';

export default function CashflowSection() {
    return (
        <section
            id="cashflow"
            className="py-20 sm:py-28 lg:py-32 border-b border-slate-200 bg-white"
        >
            <MotionReveal className="max-w-7xl mx-auto px-6 lg:px-12 space-y-16">

                {/* Section Header */}
                <div className="max-w-3xl space-y-4">
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-700 block">
                        Capital Velocity
                    </span>
                    <h2 className="font-serif text-3xl sm:text-5xl font-normal text-slate-900 leading-tight">
                        Follow the movement of your money.
                    </h2>
                    <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-normal">
                        Every taka follows a lifecycle from earned income through living expenses, liquidity reserves, and final capital compounding.
                    </p>
                </div>

                {/* 4 Sequenced Flow Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">

                    {/* 01 Inflow */}
                    <div className="rounded-xl border border-slate-200 p-6 space-y-3 bg-slate-50/70 shadow-xs flex flex-col justify-between">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-mono font-bold text-slate-700">01. Inflow</span>
                                <ArrowDownRight className="h-4 w-4 text-emerald-800" />
                            </div>
                            <h3 className="text-xl font-serif font-bold text-slate-900">Total Income</h3>
                            <div className="text-2xl font-mono font-bold text-emerald-800 tabular-nums">৳ 1,85,000</div>
                        </div>
                        <p className="text-xs text-slate-700 pt-2 border-t border-slate-200 font-sans">
                            Primary salary, consulting & business revenue
                        </p>
                    </div>

                    {/* 02 Outflow */}
                    <div className="rounded-xl border border-slate-200 p-6 space-y-3 bg-slate-50/70 shadow-xs flex flex-col justify-between">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-mono font-bold text-slate-700">02. Outflow</span>
                                <ArrowUpRight className="h-4 w-4 text-rose-700" />
                            </div>
                            <h3 className="text-xl font-serif font-bold text-slate-900">Living Costs</h3>
                            <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums">৳ 1,02,600</div>
                        </div>
                        <p className="text-xs text-slate-700 pt-2 border-t border-slate-200 font-sans">
                            Rent, utilities, family expenses & debt service
                        </p>
                    </div>

                    {/* 03 Retention */}
                    <div className="rounded-xl border border-slate-200 p-6 space-y-3 bg-slate-50/70 shadow-xs flex flex-col justify-between">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-mono font-bold text-slate-700">03. Retention</span>
                                <PiggyBank className="h-4 w-4 text-emerald-800" />
                            </div>
                            <h3 className="text-xl font-serif font-bold text-slate-900">Cash Savings</h3>
                            <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums">৳ 42,400</div>
                        </div>
                        <p className="text-xs text-slate-700 pt-2 border-t border-slate-200 font-sans">
                            Liquid emergency cushion & bank deposits
                        </p>
                    </div>

                    {/* 04 Accumulation */}
                    <div className="rounded-xl border border-slate-900 p-6 space-y-3 bg-slate-900 text-white shadow-sm flex flex-col justify-between">
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-mono font-bold text-emerald-400">04. Accumulation</span>
                                <Sparkles className="h-4 w-4 text-emerald-400" />
                            </div>
                            <h3 className="text-xl font-serif font-bold text-white">Investing</h3>
                            <div className="text-2xl font-mono font-bold text-emerald-300 tabular-nums">৳ 40,000</div>
                        </div>
                        <p className="text-xs text-slate-300 pt-2 border-t border-slate-800 font-sans">
                            Equities, DPS schemes & real asset deployment
                        </p>
                    </div>

                </div>

            </MotionReveal>
        </section>
    );
}
