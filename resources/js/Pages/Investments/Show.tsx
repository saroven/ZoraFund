import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, useForm, router } from '@inertiajs/react';
import { ArrowLeft, Plus, Layers, X, DollarSign, RotateCcw, AlertTriangle, CheckCircle } from 'lucide-react';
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

interface SaleItem {
    id: string;
    investment_id: string;
    credit_account_id: string;
    quantity_sold: number;
    sell_price: number;
    gross_proceeds: number;
    cost_basis: number;
    realized_gain: number;
    realized_gain_percentage?: number | null;
    sell_date: string;
    notes?: string | null;
    credit_account?: { id: string; name: string } | null;
}

interface LotItem {
    id: string;
    account_id?: string | null;
    name: string;
    type: string;
    symbol?: string | null;
    quantity: number;
    remaining_quantity?: number;
    is_fully_sold?: boolean;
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
    sales?: SaleItem[];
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

    const [isBuyModalOpen, setIsBuyModalOpen] = useState(false);
    const [isSellModalOpen, setIsSellModalOpen] = useState(false);
    const [sellingLot, setSellingLot] = useState<LotItem | null>(null);

    const [undoingSale, setUndoingSale] = useState<SaleItem | null>(null);

    const accountOptions = useMemo(
        () => getAccountSelectOptions(accounts, '-- Select Liquid Account --', true),
        [accounts]
    );

    const todayStr = new Date().toISOString().split('T')[0];

    // Buy Lot Form
    const buyForm = useForm({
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

    // Sell Lot Form
    const sellForm = useForm({
        quantity_sold: '',
        sell_price: formatInputValue(latestCurrentPrice),
        sell_date: todayStr,
        credit_account_id: accounts[0]?.id || '',
        notes: '',
    });

    const openBuyModal = () => {
        buyForm.clearErrors();
        buyForm.setData({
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
        setIsBuyModalOpen(true);
    };

    const openSellModal = (lot: LotItem) => {
        setSellingLot(lot);
        const maxQty = lot.remaining_quantity !== undefined ? lot.remaining_quantity : lot.quantity;
        sellForm.clearErrors();
        sellForm.setData({
            quantity_sold: formatInputValue(maxQty),
            sell_price: formatInputValue(lot.current_price || latestCurrentPrice),
            sell_date: todayStr,
            credit_account_id: lot.account_id || accounts[0]?.id || '',
            notes: `Liquidated lot from ${assetName}`,
        });
        setIsSellModalOpen(true);
    };

    const closeBuyModal = () => {
        setIsBuyModalOpen(false);
        buyForm.reset();
    };

    const closeSellModal = () => {
        setIsSellModalOpen(false);
        setSellingLot(null);
        sellForm.reset();
    };

    const handleBuySubmit = (e: React.FormEvent) => {
        e.preventDefault();
        buyForm.post(route('investments.store'), {
            onSuccess: () => closeBuyModal(),
        });
    };

    const handleSellSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!sellingLot) return;

        sellForm.post(route('investments.sales.store', sellingLot.id), {
            onSuccess: () => closeSellModal(),
        });
    };

    const confirmUndoSale = () => {
        if (!undoingSale) return;

        router.delete(route('investment-sales.destroy', undoingSale.id), {
            onSuccess: () => setUndoingSale(null),
        });
    };

    // Combine all sales for grouped or single view
    const displayLots = is_grouped ? lots : (investment ? [investment] : []);
    const allSales: SaleItem[] = useMemo(() => {
        const list: SaleItem[] = [];
        displayLots.forEach((l) => {
            if (l.sales && Array.isArray(l.sales)) {
                list.push(...l.sales);
            }
        });
        return list.sort((a, b) => new Date(b.sell_date).getTime() - new Date(a.sell_date).getTime());
    }, [displayLots]);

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
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest block">Open Valuation</span>
                        <div className="text-3xl font-bold text-slate-900 tabular-nums">
                            {formatCurrency(currentValue)}
                        </div>
                        <span className="text-xs text-slate-500 block">
                            {Number(is_grouped ? aggregate?.quantity : investment?.remaining_quantity ?? investment?.quantity).toLocaleString(undefined, { maximumFractionDigits: 8 })} Open Units @ {formatCurrency(is_grouped ? aggregate?.current_price : investment?.current_price)}
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-6 space-y-1">
                        <span className="text-[10px] text-slate-500 uppercase tracking-widest block">
                            {is_grouped ? 'Weighted-Avg Cost Basis' : 'Open Capital Invested'}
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

                {/* Purchase Lots Breakdown Table */}
                <div className="border-2 border-slate-900 bg-white p-6 space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                        <div>
                            <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider">
                                Purchase Lot Breakdown (FIFO Tax-Lot Model)
                            </h3>
                            <p className="text-xs text-slate-500 font-sans">
                                Individual purchase lots recorded for this asset position.
                            </p>
                        </div>
                        <span className="text-xs font-mono text-slate-500 font-bold">
                            {displayLots.length} {displayLots.length === 1 ? 'Lot' : 'Lots'}
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left font-mono text-xs border-collapse">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 text-[10px] uppercase">
                                    <th className="py-2.5 px-3">Purchase Date</th>
                                    <th className="py-2.5 px-3">Remaining / Original Qty</th>
                                    <th className="py-2.5 px-3">Buy Price</th>
                                    <th className="py-2.5 px-3">Open Capital</th>
                                    <th className="py-2.5 px-3">Current Valuation</th>
                                    <th className="py-2.5 px-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {displayLots.map((lot) => {
                                    const remQty = lot.remaining_quantity !== undefined ? Number(lot.remaining_quantity) : Number(lot.quantity);
                                    const origQty = Number(lot.quantity);
                                    const isClosed = remQty <= 0;

                                    const lotInvested = remQty * Number(lot.buy_price);
                                    const lotValue = remQty * Number(lot.current_price);

                                    return (
                                        <tr key={lot.id} className={`border-b border-slate-100 ${isClosed ? 'bg-slate-50 opacity-80' : 'hover:bg-slate-50'}`}>
                                            <td className="py-3 px-3 font-semibold text-slate-900">
                                                {lot.purchase_date ? formatDisplayDate(lot.purchase_date) : 'N/A'}
                                            </td>
                                            <td className="py-3 px-3 tabular-nums text-slate-700">
                                                {isClosed ? (
                                                    <span className="inline-block px-1.5 py-0.5 bg-slate-200 text-slate-700 text-[10px] font-bold uppercase">
                                                        Fully Sold ({origQty.toLocaleString(undefined, { maximumFractionDigits: 4 })})
                                                    </span>
                                                ) : (
                                                    <span>
                                                        <strong className="text-slate-900">{remQty.toLocaleString(undefined, { maximumFractionDigits: 4 })}</strong>
                                                        <span className="text-slate-400 font-normal"> / {origQty.toLocaleString(undefined, { maximumFractionDigits: 4 })} units</span>
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-3 px-3 tabular-nums text-slate-700">
                                                {formatCurrency(lot.buy_price)}
                                            </td>
                                            <td className="py-3 px-3 tabular-nums font-bold text-slate-900">
                                                {formatCurrency(lotInvested)}
                                            </td>
                                            <td className="py-3 px-3 tabular-nums font-bold text-slate-900">
                                                {formatCurrency(lotValue)}
                                            </td>
                                            <td className="py-3 px-3 text-right tabular-nums">
                                                {!isClosed && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openSellModal(lot)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-white bg-slate-900 hover:bg-slate-800 border border-slate-900 transition-colors cursor-pointer text-xs font-mono font-bold"
                                                        title="Sell / Liquidate Lot"
                                                    >
                                                        <DollarSign className="h-3.5 w-3.5 text-emerald-400" />
                                                        <span>Sell Lot</span>
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Sales Realization History Table */}
                {allSales.length > 0 && (
                    <div className="border-2 border-slate-900 bg-white p-6 space-y-4 font-sans">
                        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                            <div>
                                <h3 className="font-mono text-xs font-bold text-slate-900 uppercase tracking-wider">
                                    Realized Capital Sales History
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Closed liquidation events with recorded proceeds and realized capital gains.
                                </p>
                            </div>
                            <span className="text-xs font-mono text-slate-500 font-bold">
                                {allSales.length} {allSales.length === 1 ? 'Sale Event' : 'Sale Events'}
                            </span>
                        </div>

                        <div className="overflow-x-auto">
                            <table className="w-full text-left font-mono text-xs border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-500 text-[10px] uppercase">
                                        <th className="py-2.5 px-3">Sale Date</th>
                                        <th className="py-2.5 px-3">Units Sold</th>
                                        <th className="py-2.5 px-3">Sell Price</th>
                                        <th className="py-2.5 px-3">Gross Proceeds</th>
                                        <th className="py-2.5 px-3">Cost Basis</th>
                                        <th className="py-2.5 px-3">Credited Account</th>
                                        <th className="py-2.5 px-3 text-right">Realized Gain/Loss</th>
                                        <th className="py-2.5 px-3 text-right">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allSales.map((sale) => {
                                        const gain = Number(sale.realized_gain);
                                        const isGainPos = gain >= 0;
                                        return (
                                            <tr key={sale.id} className="border-b border-slate-100 hover:bg-slate-50">
                                                <td className="py-3 px-3 font-semibold text-slate-900">
                                                    {sale.sell_date ? formatDisplayDate(sale.sell_date) : 'N/A'}
                                                </td>
                                                <td className="py-3 px-3 tabular-nums text-slate-800 font-bold">
                                                    {Number(sale.quantity_sold).toLocaleString(undefined, { maximumFractionDigits: 4 })}
                                                </td>
                                                <td className="py-3 px-3 tabular-nums text-slate-700">
                                                    {formatCurrency(sale.sell_price)}
                                                </td>
                                                <td className="py-3 px-3 tabular-nums font-bold text-slate-900">
                                                    {formatCurrency(sale.gross_proceeds)}
                                                </td>
                                                <td className="py-3 px-3 tabular-nums text-slate-600">
                                                    {formatCurrency(sale.cost_basis)}
                                                </td>
                                                <td className="py-3 px-3 text-slate-700 font-sans text-xs">
                                                    {sale.credit_account?.name || 'Liquid Account'}
                                                </td>
                                                <td className="py-3 px-3 text-right tabular-nums">
                                                    <span className={`inline-block border px-1.5 py-0.5 text-[11px] font-bold ${isGainPos ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'}`}>
                                                        {isGainPos ? '+' : ''}{formatCurrency(gain)}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-3 text-right">
                                                    <button
                                                        type="button"
                                                        onClick={() => setUndoingSale(sale)}
                                                        className="p-1 text-slate-400 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                                        title="Undo Sale (Soft Delete)"
                                                    >
                                                        <RotateCcw className="h-3.5 w-3.5" />
                                                    </button>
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
            <Modal show={isBuyModalOpen} onClose={closeBuyModal} maxWidth="2xl">
                <form onSubmit={handleBuySubmit} className="p-6 space-y-6 font-sans">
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
                            onClick={closeBuyModal}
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
                                value={buyForm.data.name}
                                readOnly
                            />
                            <InputError message={buyForm.errors.name} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="show_type" value="Asset Type *" />
                            <TextInput
                                id="show_type"
                                type="text"
                                className="mt-1 block w-full bg-slate-50 cursor-not-allowed uppercase"
                                value={buyForm.data.type.replace('_', ' ')}
                                readOnly
                            />
                            <InputError message={buyForm.errors.type} className="mt-1" />
                        </div>

                        {symbol ? (
                            <div>
                                <InputLabel htmlFor="show_symbol" value="Ticker Symbol" />
                                <TextInput
                                    id="show_symbol"
                                    type="text"
                                    className="mt-1 block w-full bg-slate-50 cursor-not-allowed uppercase"
                                    value={buyForm.data.symbol}
                                    readOnly
                                />
                                <InputError message={buyForm.errors.symbol} className="mt-1" />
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
                                value={buyForm.data.quantity}
                                onChange={(e) => buyForm.setData('quantity', e.target.value)}
                                placeholder="1"
                                required
                            />
                            <InputError message={buyForm.errors.quantity} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="show_buy_price" value="Purchase Price per Unit (BDT) *" />
                            <TextInput
                                id="show_buy_price"
                                type="number"
                                step="any"
                                min="0"
                                className="mt-1 block w-full font-mono"
                                value={buyForm.data.buy_price}
                                onChange={(e) => buyForm.setData('buy_price', e.target.value)}
                                required
                            />
                            <InputError message={buyForm.errors.buy_price} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="show_current_price" value="Latest Valuation Price per Unit (BDT) *" />
                            <TextInput
                                id="show_current_price"
                                type="number"
                                step="any"
                                min="0"
                                className="mt-1 block w-full font-mono"
                                value={buyForm.data.current_price}
                                onChange={(e) => buyForm.setData('current_price', e.target.value)}
                                required
                            />
                            <InputError message={buyForm.errors.current_price} className="mt-1" />
                        </div>

                        <div className="md:col-span-2">
                            <InputLabel htmlFor="show_account_id" value="Deduct Capital From Account (Optional)" />
                            <SelectInput
                                id="show_account_id"
                                className="mt-1 block w-full"
                                value={buyForm.data.account_id}
                                onChange={(e) => buyForm.setData('account_id', e.target.value)}
                                options={accountOptions}
                            />
                            <InputError message={buyForm.errors.account_id} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="show_purchase_date" value="Purchase Date" />
                            <DatePicker
                                id="show_purchase_date"
                                className="mt-1 block w-full"
                                value={buyForm.data.purchase_date}
                                onChange={(val) => buyForm.setData('purchase_date', val)}
                            />
                            <InputError message={buyForm.errors.purchase_date} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="show_notes" value="Notes / Reference" />
                            <TextInput
                                id="show_notes"
                                type="text"
                                className="mt-1 block w-full"
                                value={buyForm.data.notes}
                                onChange={(e) => buyForm.setData('notes', e.target.value)}
                                placeholder="Brokerage lot reference..."
                            />
                            <InputError message={buyForm.errors.notes} className="mt-1" />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                        <SecondaryButton type="button" onClick={closeBuyModal}>
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton disabled={buyForm.processing} className="bg-emerald-700 hover:bg-emerald-800 border-2 border-slate-900 text-white font-bold">
                            {buyForm.processing ? 'Recording Lot...' : 'Confirm Buy Lot'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Sell Lot Modal */}
            <Modal show={isSellModalOpen} onClose={closeSellModal} maxWidth="xl">
                <form onSubmit={handleSellSubmit} className="p-6 space-y-6 font-sans">
                    <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                        <div>
                            <h3 className="font-serif font-bold text-xl text-slate-900 flex items-center gap-2">
                                <DollarSign className="h-5 w-5 text-emerald-600" />
                                Record Asset Liquidation / Sale
                            </h3>
                            <p className="text-xs font-mono text-slate-500 uppercase mt-0.5">
                                Selling lot of {assetName} {sellingLot?.purchase_date ? `(Purchased ${formatDisplayDate(sellingLot.purchase_date)})` : ''}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={closeSellModal}
                            className="p-1 text-slate-400 hover:text-slate-900 border border-transparent hover:border-slate-300"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 border border-slate-200 font-mono text-xs">
                            <div>
                                <span className="text-[10px] text-slate-500 uppercase block">Lot Buy Price</span>
                                <span className="font-bold text-slate-900">{formatCurrency(sellingLot?.buy_price || 0)}</span>
                            </div>
                            <div>
                                <span className="text-[10px] text-slate-500 uppercase block">Available Lot Qty</span>
                                <span className="font-bold text-slate-900">{Number(sellingLot?.remaining_quantity ?? sellingLot?.quantity ?? 0).toLocaleString(undefined, { maximumFractionDigits: 4 })} units</span>
                            </div>
                        </div>

                        <div>
                            <InputLabel htmlFor="sell_quantity_sold" value="Quantity to Sell *" />
                            <TextInput
                                id="sell_quantity_sold"
                                type="number"
                                step="any"
                                min="0.00000001"
                                max={sellingLot?.remaining_quantity ?? sellingLot?.quantity}
                                className="mt-1 block w-full font-mono"
                                value={sellForm.data.quantity_sold}
                                onChange={(e) => sellForm.setData('quantity_sold', e.target.value)}
                                required
                            />
                            <InputError message={sellForm.errors.quantity_sold} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="sell_price" value="Realized Price per Unit (BDT) *" />
                            <TextInput
                                id="sell_price"
                                type="number"
                                step="any"
                                min="0"
                                className="mt-1 block w-full font-mono"
                                value={sellForm.data.sell_price}
                                onChange={(e) => sellForm.setData('sell_price', e.target.value)}
                                required
                            />
                            <InputError message={sellForm.errors.sell_price} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="sell_credit_account_id" value="Credit Proceeds To Account *" />
                            <SelectInput
                                id="sell_credit_account_id"
                                className="mt-1 block w-full"
                                value={sellForm.data.credit_account_id}
                                onChange={(e) => sellForm.setData('credit_account_id', e.target.value)}
                                options={accountOptions}
                                required
                            />
                            <InputError message={sellForm.errors.credit_account_id} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="sell_date" value="Sale Date *" />
                            <DatePicker
                                id="sell_date"
                                className="mt-1 block w-full"
                                value={sellForm.data.sell_date}
                                onChange={(val) => sellForm.setData('sell_date', val)}
                            />
                            <InputError message={sellForm.errors.sell_date} className="mt-1" />
                        </div>

                        <div>
                            <InputLabel htmlFor="sell_notes" value="Notes / Brokerage Confirmation" />
                            <TextInput
                                id="sell_notes"
                                type="text"
                                className="mt-1 block w-full"
                                value={sellForm.data.notes}
                                onChange={(e) => sellForm.setData('notes', e.target.value)}
                                placeholder="Broker sale reference ID..."
                            />
                            <InputError message={sellForm.errors.notes} className="mt-1" />
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                        <SecondaryButton type="button" onClick={closeSellModal}>
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton disabled={sellForm.processing} className="bg-slate-900 hover:bg-slate-800 border-2 border-slate-900 text-white font-bold">
                            {sellForm.processing ? 'Recording Sale...' : 'Confirm Realized Sale'}
                        </PrimaryButton>
                    </div>
                </form>
            </Modal>

            {/* Undo Sale Confirmation Warning Modal */}
            <Modal show={!!undoingSale} onClose={() => setUndoingSale(null)} maxWidth="lg">
                <div className="p-6 space-y-6 font-sans">
                    <div className="flex items-center gap-3 border-b border-amber-200 pb-4 text-amber-800">
                        <div className="h-10 w-10 border border-amber-300 bg-amber-50 flex items-center justify-center shrink-0">
                            <AlertTriangle className="h-5 w-5 text-amber-600" />
                        </div>
                        <div>
                            <h3 className="font-serif font-bold text-lg text-slate-900">
                                Confirm Undo Sale Record
                            </h3>
                            <p className="text-xs font-mono uppercase text-amber-800">
                                Important Ledger Consequence Notice
                            </p>
                        </div>
                    </div>

                    <div className="space-y-3 text-sm text-slate-700 bg-amber-50/50 p-4 border border-amber-200">
                        <p className="font-semibold text-slate-900">
                            Undoing this sale will restore {undoingSale?.quantity_sold} units back to your open lot remaining quantity.
                        </p>
                        <p className="text-xs leading-relaxed text-slate-600">
                            <strong>Note on Account Balance:</strong> Soft-deleting this sale record will <u>NOT</u> automatically deduct or reverse the credited proceeds ({formatCurrency(undoingSale?.gross_proceeds || 0)}) from your liquid account ({undoingSale?.credit_account?.name || 'Liquid Account'}). Any required account balance correction must be made manually.
                        </p>
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
                        <SecondaryButton type="button" onClick={() => setUndoingSale(null)}>
                            Cancel
                        </SecondaryButton>
                        <PrimaryButton onClick={confirmUndoSale} className="bg-rose-700 hover:bg-rose-800 border-2 border-slate-900 text-white font-bold">
                            Confirm Undo Sale
                        </PrimaryButton>
                    </div>
                </div>
            </Modal>
        </AppLayout>
    );
}
