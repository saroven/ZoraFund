import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Plus, Layers, X, Lock } from 'lucide-react';
import { useState, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import SelectInput from '@/Components/SelectInput';
import DatePicker from '@/Components/DatePicker';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import { formatCurrency, formatDisplayDate, formatInputValue } from '@/lib/formatters';
import { getAccountSelectOptions } from '@/constants/selectOptions';

interface LotItem {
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
    account?: { id: string; name: string } | null;
}

interface AggregateHolding {
    name: string;
    type: string;
    symbol?: string | null;
    quantity: number;
    buy_price: number;
    current_price: number;
    total_invested: number;
    current_value: number;
    gain_loss: number;
    gain_loss_percentage: number;
    currency: string;
    lot_count: number;
}

interface AccountOption {
    id: string;
    name: string;
    balance: number;
}

interface Props {
    is_grouped: boolean;
    investment?: LotItem;
    aggregate?: AggregateHolding;
    lots?: LotItem[];
    accounts?: AccountOption[];
}

export default function Show({ is_grouped, investment, aggregate, lots = [], accounts = [] }: Props) {
    const assetName = is_grouped ? (aggregate?.name || '') : (investment?.name || '');
    const assetType = is_grouped ? (aggregate?.type || 'stock') : (investment?.type || 'stock');
    const symbol = is_grouped ? (aggregate?.symbol || '') : (investment?.symbol || '');

    const latestCurrentPrice = is_grouped
        ? (aggregate?.current_price || 0)
        : (investment?.current_price || 0);

    const totalInvested = is_grouped ? Number(aggregate?.total_invested || 0) : Number(investment?.total_invested || 0);
    const currentValue = is_grouped ? Number(aggregate?.current_value || 0) : Number(investment?.current_value || 0);
    const gain = currentValue - totalInvested;
    const pct = totalInvested > 0 ? (gain / totalInvested) * 100 : 0;
    const isPositive = gain >= 0;

    const [isModalOpen, setIsModalOpen] = useState(false);

    const accountOptions = useMemo(
        () => getAccountSelectOptions(accounts, '-- No Account Deduction (Track Only) --', true),
        [accounts]
    );

    const todayStr = new Date().toISOString().split('T')[0];

    const { data, setData, post, processing, errors, reset, clearErrors } = useForm({
        name: assetName,
        type: assetType,
        symbol: symbol,
        quantity: '1',
        buy_price: formatInputValue(latestCurrentPrice),
        current_price: formatInputValue(latestCurrentPrice),
        currency: 'BDT',
        account_id: is_grouped ? (lots[0]?.account_id || '') : (investment?.account_id || ''),
        purchase_date: todayStr,
        maturity_date: '',
        expected_return_rate: '',
        notes: `Additional lot purchase for ${assetName}`,
    });

    const openBuyModal = () => {
        clearErrors();
        setData({
            name: assetName,
            type: assetType,
            symbol: symbol,
            quantity: '1',
            buy_price: formatInputValue(latestCurrentPrice),
            current_price: formatInputValue(latestCurrentPrice),
            currency: 'BDT',
            account_id: is_grouped ? (lots[0]?.account_id || '') : (investment?.account_id || ''),
            purchase_date: todayStr,
            maturity_date: '',
            expected_return_rate: '',
            notes: `Additional lot purchase for ${assetName}`,
        });
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        reset();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(route('investments.store'), {
            onSuccess: () => closeModal(),
        });
    };

    return (
        <AppLayout header={`Holding: ${assetName}`}>
            <Head title={`Holding - ${assetName}`} />

            <div className="space-y-6 font-sans max-w-5xl mx-auto">
                {/* Navigation Header */}
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div className="flex items-center gap-3">
                        <Link
                            href={route('investments.index')}
                            className="p-2 border border-slate-300 hover:border-slate-900 transition-colors text-slate-700"
                        >
                            <ArrowLeft className="h-4 w-4" />
                        </Link>
                        <div>
                            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">
                                {is_grouped ? 'CONSOLIDATED ASSET HOLDING (TAX-LOT MODEL)' : 'SINGLE ASSET POSITION DETAILED VIEW'}
                            </span>
                            <h2 className="font-serif text-3xl font-bold text-slate-900 flex items-center gap-2">
                                {assetName}
                                {symbol ? <span className="text-sm font-mono font-normal text-slate-500 uppercase">({symbol})</span> : null}
                            </h2>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 font-mono text-xs">
                        {is_grouped && (
                            <span className="border border-slate-300 px-2.5 py-1 font-bold text-slate-700 bg-slate-50 flex items-center gap-1">
                                <Layers className="h-3.5 w-3.5 text-slate-500" />
                                {aggregate?.lot_count} {aggregate?.lot_count === 1 ? 'Purchase Lot' : 'Purchase Lots'}
                            </span>
                        )}
                        <span className="border-2 border-slate-900 px-3 py-1 font-bold uppercase bg-background">
                            {assetType?.replace('_', ' ')}
                        </span>
                        <button
                            type="button"
                            onClick={openBuyModal}
                            className="inline-flex items-center gap-1 px-3 py-1 text-white bg-emerald-700 hover:bg-emerald-800 border-2 border-slate-900 transition-colors cursor-pointer font-bold uppercase"
                            title="Record New Purchase Lot (Buy More)"
                        >
                            <Plus className="h-3.5 w-3.5" />
                            <span>Buy More</span>
                        </button>
                    </div>
                </div>

                {/* 3-KPI Valuation Header */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
                    <div className="border-2 border-slate-900 bg-white p-6 space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest block">Total Valuation</span>
                        <div className="text-3xl font-bold text-slate-900 tabular-nums">
                            {formatCurrency(currentValue)}
                        </div>
                        <span className="text-xs text-slate-500 block">
                            {Number(is_grouped ? aggregate?.quantity : investment?.quantity).toLocaleString(undefined, { maximumFractionDigits: 8 })} Units @ {formatCurrency(is_grouped ? aggregate?.current_price : investment?.current_price)}
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-6 space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest block">
                            {is_grouped ? 'Weighted-Avg Cost Basis' : 'Principal Invested'}
                        </span>
                        <div className="text-3xl font-bold text-slate-900 tabular-nums">
                            {formatCurrency(totalInvested)}
                        </div>
                        <span className="text-xs text-slate-500 block">
                            Avg Buy Price: {formatCurrency(is_grouped ? aggregate?.buy_price : investment?.buy_price)}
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

                {/* Grouped Mode: Individual Purchase Lots Breakdown */}
                {is_grouped && lots.length > 0 && (
                    <div className="border-2 border-slate-900 bg-white p-6 space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div>
                                <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider">Purchase Lot Breakdown (FIFO Tax-Lot Tracking)</h3>
                                <p className="text-xs text-slate-500 font-sans">Individual lots purchased over time for this asset symbol.</p>
                            </div>
                            <span className="text-xs font-mono text-slate-500 font-bold">{lots.length} Active Lots</span>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left font-mono text-xs border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 text-[10px] uppercase">
                                        <th className="py-2.5 px-3">Purchase Date</th>
                                        <th className="py-2.5 px-3">Quantity / Units</th>
                                        <th className="py-2.5 px-3">Buy Price</th>
                                        <th className="py-2.5 px-3">Total Invested</th>
                                        <th className="py-2.5 px-3">Current Valuation</th>
                                        <th className="py-2.5 px-3 text-right">Lot P&L</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {lots.map((lot) => {
                                        const lotInvested = Number(lot.total_invested);
                                        const lotValue = Number(lot.current_value);
                                        const lotGain = lotValue - lotInvested;
                                        const lotPct = lotInvested > 0 ? (lotGain / lotInvested) * 100 : 0;
                                        const lotPos = lotGain >= 0;

                                        return (
                                            <tr key={lot.id} className="border-b border-slate-100 hover:bg-slate-50">
                                                <td className="py-3 px-3 font-semibold text-slate-900">
                                                    {lot.purchase_date ? formatDisplayDate(lot.purchase_date) : 'N/A'}
                                                </td>
                                                <td className="py-3 px-3 tabular-nums text-slate-700">
                                                    {Number(lot.quantity).toLocaleString(undefined, { maximumFractionDigits: 8 })}
                                                </td>
                                                <td className="py-3 px-3 tabular-nums text-slate-700">
                                                    {formatCurrency(lot.buy_price)}
                                                </td>
                                                <td className="py-3 px-3 tabular-nums font-bold text-slate-900">
                                                    {formatCurrency(lot.total_invested)}
                                                </td>
                                                <td className="py-3 px-3 tabular-nums font-bold text-slate-900">
                                                    {formatCurrency(lot.current_value)}
                                                </td>
                                                <td className="py-3 px-3 text-right tabular-nums">
                                                    <span className={`inline-block px-1.5 py-0.5 text-[11px] font-bold ${lotPos ? 'text-emerald-700' : 'text-rose-700'}`}>
                                                        {lotPos ? '+' : ''}{formatCurrency(lotGain)} ({lotPos ? '+' : ''}{lotPct.toFixed(1)}%)
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Single-Lot Mode Notes */}
                {!is_grouped && investment?.notes && (
                    <div className="border-2 border-slate-900 bg-white p-6 space-y-2">
                        <h4 className="font-mono text-xs font-bold text-slate-500 uppercase tracking-widest">POSITION NOTES</h4>
                        <p className="text-sm font-sans text-slate-800 whitespace-pre-line">{investment.notes}</p>
                    </div>
                )}
            </div>

            {/* Buy Lot Modal */}
            <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                <form onSubmit={handleSubmit} className="p-6 space-y-6 font-sans">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                        <div>
                            <h3 className="font-serif font-bold text-xl text-slate-900">
                                Record New Purchase Lot
                            </h3>
                            <p className="text-xs font-mono text-slate-500 uppercase mt-0.5">
                                Buying more of {assetName} {symbol ? `(${symbol})` : ''}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={closeModal}
                            className="p-1 text-slate-400 hover:text-slate-900 border border-transparent hover:border-slate-300"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <InputLabel htmlFor="show_name" value="Asset Name *" />
                            <TextInput
                                id="show_name"
                                type="text"
                                className="mt-1 block w-full bg-slate-50 cursor-not-allowed"
                                value={data.name}
                                readOnly
                            />
                            <InputError message={errors.name} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="show_type" value="Asset Type *" />
                            <TextInput
                                id="show_type"
                                type="text"
                                className="mt-1 block w-full bg-slate-50 cursor-not-allowed uppercase"
                                value={data.type.replace('_', ' ')}
                                readOnly
                            />
                            <InputError message={errors.type} className="mt-1" />
                        </div>

                        {symbol ? (
                            <div>
                                <InputLabel htmlFor="show_symbol" value="Ticker Symbol" />
                                <TextInput
                                    id="show_symbol"
                                    type="text"
                                    className="mt-1 block w-full bg-slate-50 cursor-not-allowed uppercase"
                                    value={data.symbol}
                                    readOnly
                                />
                                <InputError message={errors.symbol} className="mt-1" />
                            </div>
                        ) : null}

                        <div>
                            <InputLabel htmlFor="show_quantity" value="Quantity / Units Bought *" />
                            <TextInput
                                id="show_quantity"
                                type="number"
                                step="any"
                                min="0.00000001"
                                className="mt-1 block w-full font-mono"
                                value={data.quantity}
                                onChange={(e) => setData('quantity', e.target.value)}
                                placeholder="1"
                                required
                            />
                            <InputError message={errors.quantity} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="show_buy_price" value="Purchase Price per Unit (BDT) *" />
                            <TextInput
                                id="show_buy_price"
                                type="number"
                                step="any"
                                min="0"
                                className="mt-1 block w-full font-mono"
                                value={data.buy_price}
                                onChange={(e) => setData('buy_price', e.target.value)}
                                required
                            />
                            <InputError message={errors.buy_price} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="show_current_price" value="Latest Valuation Price per Unit (BDT) *" />
                            <TextInput
                                id="show_current_price"
                                type="number"
                                step="any"
                                min="0"
                                className="mt-1 block w-full font-mono"
                                value={data.current_price}
                                onChange={(e) => setData('current_price', e.target.value)}
                                required
                            />
                            <InputError message={errors.current_price} className="mt-1" />
                        </div>

                        <div className="md:col-span-2">
                            <InputLabel htmlFor="show_account_id" value="Deduct Capital From Account (Optional)" />
                            <SelectInput
                                id="show_account_id"
                                className="mt-1 block w-full"
                                value={data.account_id}
                                onChange={(e) => setData('account_id', e.target.value)}
                                options={accountOptions}
                            />
                            <InputError message={errors.account_id} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="show_purchase_date" value="Purchase Date" />
                            <DatePicker
                                id="show_purchase_date"
                                className="mt-1 block w-full"
                                value={data.purchase_date}
                                onChange={(val) => setData('purchase_date', val)}
                            />
                            <InputError message={errors.purchase_date} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="show_notes" value="Notes / Reference" />
                            <TextInput
                                id="show_notes"
                                type="text"
                                className="mt-1 block w-full"
                                value={data.notes}
                                onChange={(e) => setData('notes', e.target.value)}
                                placeholder="Brokerage lot reference..."
                            />
                            <InputError message={errors.notes} className="mt-1" />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                        <SecondaryButton type="button" onClick={closeModal}>
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton disabled={processing} className="bg-emerald-700 hover:bg-emerald-800 border-2 border-slate-900 text-white font-bold">
                            {processing ? 'Recording Lot...' : 'Confirm Buy Lot'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>
        </AppLayout>
    );
}
