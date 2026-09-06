import AppLayout from '@/Layouts/AppLayout';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, TrendingUp, TrendingDown, Calendar, Building2, Wallet, Coins, Shield, BarChart2, Briefcase } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';

interface InvestmentItem {
    id: string;
    account_id?: string | null;
    name: string;
    type: string;
    symbol?: string | null;
    quantity: number;
    buy_price: number;
    current_price: number;
    total_invested: number;
    current_value: number;
    currency: string;
    purchase_date?: string | null;
    maturity_date?: string | null;
    expected_return_rate?: number | null;
    notes?: string | null;
    created_at?: string;
}

interface Props {
    investment: InvestmentItem;
}

export default function Show({ investment }: Props) {
    const gain = Number(investment.current_value) - Number(investment.total_invested);
    const pct = Number(investment.total_invested) > 0 ? (gain / Number(investment.total_invested)) * 100 : 0;
    const isPositive = gain >= 0;

    return (
        <AppLayout header={`Position: ${investment.name}`}>
            <Head title={`Investment - ${investment.name}`} />

            <div className="space-y-6 font-sans max-w-5xl mx-auto">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div className="flex items-center gap-3">
                        <Link
                            href={route('investments.index')}
                            className="p-2 border border-slate-300 hover:border-slate-900 transition-colors text-slate-700"
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                        <div>
                            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">ASSET POSITION DETAILED VIEW</span>
                            <h2 className="font-serif text-3xl font-bold text-slate-900">{investment.name}</h2>
                        </div>
                    </div>

                    <span className="border-2 border-slate-900 px-3 py-1 font-mono text-xs font-bold uppercase bg-background">
                        {investment.type.replace('_', ' ')}
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
                    <div className="border-2 border-slate-900 bg-white p-6 space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest block">Current Market Valuation</span>
                        <div className="text-3xl font-bold text-slate-900 tabular-nums">
                            {formatCurrency(investment.current_value)}
                        </div>
                        <span className="text-xs text-slate-500 block">
                            {Number(investment.quantity).toLocaleString(undefined, { maximumFractionDigits: 8 })} Units @ {formatCurrency(investment.current_price)}
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-6 space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest block">Principal Invested</span>
                        <div className="text-3xl font-bold text-slate-900 tabular-nums">
                            {formatCurrency(investment.total_invested)}
                        </div>
                        <span className="text-xs text-slate-500 block">
                            Unit Buy Price: {formatCurrency(investment.buy_price)}
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-6 space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest block">Unrealized Net P&L</span>
                        <div className={`text-3xl font-bold tabular-nums ${isPositive ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {isPositive ? '+' : ''}{formatCurrency(gain)}
                        </div>
                        <span className={`inline-block border px-2 py-0.5 text-xs font-bold ${isPositive ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'}`}>
                            {isPositive ? '+' : ''}{pct.toFixed(2)}% Return
                        </span>
                    </div>
                </div>

                {investment.notes && (
                    <div className="border-2 border-slate-900 bg-white p-6 space-y-2">
                        <h4 className="font-mono text-xs font-bold text-slate-500 uppercase tracking-widest">POSITION NOTES</h4>
                        <p className="text-sm font-sans text-slate-800 whitespace-pre-line">{investment.notes}</p>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
