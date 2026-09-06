import AppLayout from '@/Layouts/AppLayout';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    Plus,
    TrendingUp,
    TrendingDown,
    Building2,
    DollarSign,
    Briefcase,
    Shield,
    Coins,
    BarChart2,
    ArrowUpRight,
    Edit2,
    Trash2,
    RotateCcw,
    X,
    Lock
} from 'lucide-react';
import { useState, useEffect, useMemo } from 'react';
import Modal from '@/Components/Modal';
import InputLabel from '@/Components/InputLabel';
import TextInput from '@/Components/TextInput';
import InputError from '@/Components/InputError';
import SelectInput from '@/Components/SelectInput';
import DatePicker from '@/Components/DatePicker';
import DataView, { Column } from '@/Components/DataView';
import PrimaryButton from '@/Components/PrimaryButton';
import SecondaryButton from '@/Components/SecondaryButton';
import { formatCurrency, formatInputValue } from '@/lib/formatters';
import { INVESTMENT_TYPE_OPTIONS, GROUPABLE_INVESTMENT_TYPES, getAccountSelectOptions } from '@/constants/selectOptions';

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
    gain_loss?: number;
    gain_loss_percentage?: number;
    currency: string;
    purchase_date?: string | null;
    maturity_date?: string | null;
    expected_return_rate?: number | null;
    notes?: string | null;
    deleted_at?: string | null;
    account?: { id: string; name: string } | null;
}

interface SummaryAllocation {
    type: string;
    count: number;
    total_value: number;
    percentage: number;
}

interface InvestmentSummary {
    total_invested: number;
    total_current_value: number;
    unrealized_gain_loss?: number;
    realized_gain_loss?: number;
    total_gain_loss: number;
    overall_roi_percentage: number;
    allocation_by_type: SummaryAllocation[];
}

interface AccountOption {
    id: string;
    name: string;
    balance: number;
}

interface Props {
    investments: InvestmentItem[];
    closedInvestments?: InvestmentItem[];
    trashedInvestments?: InvestmentItem[];
    summary: InvestmentSummary;
    accounts: AccountOption[];
}

export default function Index({ investments = [], closedInvestments = [], trashedInvestments = [], summary, accounts = [] }: Props) {
    const { url } = usePage();
    const [searchQuery, setSearchQuery] = useState(() =>
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('search') || '' : ''
    );

    useEffect(() => {
        try {
            const param = new URL(url as string, window.location.origin).searchParams.get('search') || '';
            setSearchQuery(param);
        } catch {
            /* keep current */
        }
    }, [url]);

    const [selectedType, setSelectedType] = useState<string>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingInvestment, setEditingInvestment] = useState<InvestmentItem | null>(null);

    useEffect(() => {
        if (selectedType === 'trashed' && trashedInvestments.length === 0) {
            setSelectedType('all');
        }
    }, [selectedType, trashedInvestments]);

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'stock':
                return <TrendingUp className="h-4 w-4 text-slate-900" />;
            case 'fdr':
                return <Building2 className="h-4 w-4 text-slate-900" />;
            case 'mutual_fund':
                return <BarChart2 className="h-4 w-4 text-slate-900" />;
            case 'real_estate':
                return <Briefcase className="h-4 w-4 text-slate-900" />;
            case 'crypto':
                return <Coins className="h-4 w-4 text-slate-900" />;
            case 'commodity':
                return <DollarSign className="h-4 w-4 text-slate-900" />;
            default:
                return <Shield className="h-4 w-4 text-slate-900" />;
        }
    };

    const baseCurrency = 'BDT';

    const { data, setData, post, put, delete: destroy, processing, errors, reset, clearErrors } = useForm({
        name: '',
        type: 'stock',
        symbol: '',
        quantity: '1',
        buy_price: '',
        current_price: '',
        currency: 'BDT',
        account_id: '',
        purchase_date: '',
        maturity_date: '',
        expected_return_rate: '',
        notes: '',
    });

    const openAddModal = () => {
        reset();
        clearErrors();
        setEditingInvestment(null);
        setIsModalOpen(true);
    };

    const openBuyMoreModal = (inv: InvestmentItem) => {
        setEditingInvestment(null);
        const today = new Date().toISOString().split('T')[0];
        const defaultPrice = Number(inv.current_price) > 0 ? Number(inv.current_price) : Number(inv.buy_price);
        setData({
            name: inv.name,
            type: inv.type,
            symbol: inv.symbol || '',
            quantity: '1',
            buy_price: formatInputValue(defaultPrice),
            current_price: formatInputValue(defaultPrice),
            currency: inv.currency || 'BDT',
            account_id: inv.account_id || '',
            purchase_date: today,
            maturity_date: '',
            expected_return_rate: inv.expected_return_rate ? formatInputValue(inv.expected_return_rate) : '',
            notes: `Additional lot purchase for ${inv.name}`,
        });
        clearErrors();
        setIsModalOpen(true);
    };

    const openEditModal = (inv: InvestmentItem) => {
        setEditingInvestment(inv);
        setData({
            name: inv.name,
            type: inv.type,
            symbol: inv.symbol || '',
            quantity: formatInputValue(inv.quantity),
            buy_price: formatInputValue(inv.buy_price),
            current_price: formatInputValue(inv.current_price),
            currency: inv.currency || 'BDT',
            account_id: inv.account_id || '',
            purchase_date: inv.purchase_date || '',
            maturity_date: inv.maturity_date || '',
            expected_return_rate: inv.expected_return_rate ? formatInputValue(inv.expected_return_rate) : '',
            notes: inv.notes || '',
        });
        clearErrors();
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setEditingInvestment(null);
        reset();
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingInvestment) {
            put(route('investments.update', editingInvestment.id), {
                onSuccess: () => closeModal(),
            });
        } else {
            post(route('investments.store'), {
                onSuccess: () => closeModal(),
            });
        }
    };

    const handleDelete = (inv: InvestmentItem) => {
        if (confirm(`Are you sure you want to delete "${inv.name}"? (The linked account balance deduction will remain in your audit ledger.)`)) {
            destroy(route('investments.destroy', inv.id));
        }
    };

    const handleRestore = (inv: InvestmentItem) => {
        if (confirm(`Restore "${inv.name}" to your active portfolio?`)) {
            router.post(route('investments.restore', inv.id));
        }
    };

    const handleRecreatePosition = (inv: InvestmentItem) => {
        if (confirm(`Re-creating will delete "${inv.name}" and open a fresh form with pre-filled details so you can correct your quantity or buy price. Continue?`)) {
            destroy(route('investments.destroy', inv.id), {
                onSuccess: () => {
                    setEditingInvestment(null);
                    setData({
                        name: inv.name,
                        type: inv.type,
                        symbol: inv.symbol || '',
                        quantity: formatInputValue(inv.quantity),
                        buy_price: formatInputValue(inv.buy_price),
                        current_price: formatInputValue(inv.current_price),
                        currency: inv.currency || 'BDT',
                        account_id: '',
                        purchase_date: inv.purchase_date || '',
                        maturity_date: inv.maturity_date || '',
                        expected_return_rate: inv.expected_return_rate ? formatInputValue(inv.expected_return_rate) : '',
                        notes: inv.notes || '',
                    });
                    clearErrors();
                    setIsModalOpen(true);
                }
            });
        }
    };

    const filteredInvestments = useMemo(() => {
        let sourceList = investments;
        if (selectedType === 'trashed') {
            sourceList = trashedInvestments;
        } else if (selectedType === 'closed') {
            sourceList = closedInvestments;
        }

        return sourceList.filter((inv) => {
            const matchesSearch =
                inv.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (inv.symbol && inv.symbol.toLowerCase().includes(searchQuery.toLowerCase()));
            const matchesType =
                selectedType === 'all' ||
                selectedType === 'trashed' ||
                selectedType === 'closed' ||
                inv.type === selectedType;
            return matchesSearch && matchesType;
        });
    }, [investments, trashedInvestments, closedInvestments, searchQuery, selectedType]);

    const typeCounts = useMemo(() => {
        const counts: Record<string, number> = { all: investments.length };
        investments.forEach((inv) => {
            counts[inv.type] = (counts[inv.type] || 0) + 1;
        });
        return counts;
    }, [investments]);

    const typeTabs = useMemo(() => {
        const tabs = [
            { key: 'all', label: `All Open (${typeCounts.all})` },
            { key: 'stock', label: `Stocks (${typeCounts.stock || 0})` },
            { key: 'fdr', label: `FDR/DPS (${typeCounts.fdr || 0})` },
            { key: 'mutual_fund', label: `Mutual Funds (${typeCounts.mutual_fund || 0})` },
            { key: 'crypto', label: `Crypto (${typeCounts.crypto || 0})` },
            { key: 'real_estate', label: `Real Estate (${typeCounts.real_estate || 0})` },
        ];
        if (closedInvestments.length > 0) {
            tabs.push({ key: 'closed', label: `Closed (${closedInvestments.length})` });
        }
        if (trashedInvestments.length > 0) {
            tabs.push({ key: 'trashed', label: `Archived (${trashedInvestments.length})` });
        }
        return tabs;
    }, [typeCounts, closedInvestments, trashedInvestments]);

    const accountOptions = useMemo(
        () => getAccountSelectOptions(accounts, '-- No Account Deduction (Track Only) --', true),
        [accounts]
    );

    const columns: Column<InvestmentItem>[] = [
        {
            key: 'name',
            header: 'Asset Name',
            render: (inv) => {
                const icon = getTypeIcon(inv.type);
                const isTrashed = selectedType === 'trashed';
                const isGroupedType = GROUPABLE_INVESTMENT_TYPES.includes(inv.type) && !!inv.symbol;
                const showHref = isGroupedType
                    ? route('investments.holdings.show', { type: inv.type, symbol: inv.symbol! })
                    : route('investments.show', inv.id);

                return (
                    <div className="flex items-center gap-3">
                        <div className="h-8 w-8 border border-slate-300 bg-background flex items-center justify-center shrink-0">
                            {icon}
                        </div>
                        <div>
                            {isTrashed ? (
                                <span className="font-bold text-slate-500 line-through">{inv.name}</span>
                            ) : (
                                <Link href={showHref} className="font-bold text-slate-900 hover:underline">
                                    {inv.name}
                                </Link>
                            )}
                            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mt-0.5">
                                {inv.symbol ? `${inv.symbol} • ` : ''}{inv.type.replace('_', ' ')}
                            </span>
                        </div>
                    </div>
                );
            }
        },
        {
            key: 'quantity',
            header: 'Units / Qty',
            render: (inv) => (
                <span className="text-xs font-mono font-semibold tabular-nums text-slate-700">
                    {Number(inv.quantity).toLocaleString(undefined, { maximumFractionDigits: 8 })}
                </span>
            )
        },
        {
            key: 'invested',
            header: 'Capital Invested',
            align: 'right',
            render: (inv) => (
                <span className="text-xs font-mono font-bold tabular-nums text-slate-900">
                    {formatCurrency(inv.total_invested)}
                </span>
            )
        },
        {
            key: 'current_value',
            header: 'Current Valuation',
            align: 'right',
            render: (inv) => (
                <span className="text-xs font-mono font-bold tabular-nums text-slate-900">
                    {formatCurrency(inv.current_value)}
                </span>
            )
        },
        {
            key: 'gain_loss',
            header: 'Unrealized P&L',
            align: 'right',
            render: (inv) => {
                const gain = Number(inv.current_value) - Number(inv.total_invested);
                const pct = Number(inv.total_invested) > 0 ? (gain / Number(inv.total_invested)) * 100 : 0;
                const isPositive = gain >= 0;
                return (
                    <div className="flex flex-col items-end">
                        <span className={`text-xs font-mono font-bold tabular-nums ${isPositive ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {isPositive ? '+' : ''}{formatCurrency(gain)}
                        </span>
                        <span className={`text-[10px] font-mono font-bold border px-1.5 py-0.5 mt-0.5 ${isPositive ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'}`}>
                            {isPositive ? '+' : ''}{pct.toFixed(2)}%
                        </span>
                    </div>
                );
            }
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (inv) => {
                const isGroupedType = GROUPABLE_INVESTMENT_TYPES.includes(inv.type) && !!inv.symbol;
                const showHref = isGroupedType
                    ? route('investments.holdings.show', { type: inv.type, symbol: inv.symbol! })
                    : route('investments.show', inv.id);

                return (
                    <div className="flex items-center justify-end gap-1 font-mono text-xs">
                        {selectedType === 'trashed' ? (
                            <button
                                type="button"
                                onClick={() => handleRestore(inv)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-slate-900 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-300 hover:border-emerald-600 transition-colors cursor-pointer text-xs font-mono font-bold"
                                title="Restore Investment"
                                aria-label={`Restore ${inv.name}`}
                            >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Restore</span>
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => openBuyMoreModal(inv)}
                                    className="inline-flex items-center gap-1 px-2 py-1 text-slate-900 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-300 hover:border-emerald-600 transition-colors cursor-pointer text-xs font-mono font-bold"
                                    title="Record New Purchase Lot (Buy More)"
                                    aria-label={`Buy more ${inv.name}`}
                                >
                                    <Plus className="h-3.5 w-3.5" />
                                    <span>Buy</span>
                                </button>
                                <Link
                                    href={showHref}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors"
                                title="Inspect Details"
                                aria-label={`Inspect ${inv.name}`}
                            >
                                <ArrowUpRight className="h-3.5 w-3.5" />
                            </Link>
                            <button
                                type="button"
                                onClick={() => openEditModal(inv)}
                                className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                title="Edit Investment"
                                aria-label={`Edit ${inv.name}`}
                            >
                                <Edit2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                                type="button"
                                onClick={() => handleDelete(inv)}
                                className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                title="Delete Investment"
                                aria-label={`Delete ${inv.name}`}
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                            </button>
                        </>
                    )}
                </div>
            );
        }
    }
];

    const renderInvestmentCard = (inv: InvestmentItem) => {
        const icon = getTypeIcon(inv.type);
        const isTrashed = selectedType === 'trashed' || !!inv.deleted_at;
        const gain = Number(inv.current_value) - Number(inv.total_invested);
        const pct = Number(inv.total_invested) > 0 ? (gain / Number(inv.total_invested)) * 100 : 0;
        const isPositive = gain >= 0;
        const isGroupedType = GROUPABLE_INVESTMENT_TYPES.includes(inv.type) && !!inv.symbol;
        const cardShowHref = isGroupedType
            ? route('investments.holdings.show', { type: inv.type, symbol: inv.symbol! })
            : route('investments.show', inv.id);

        return (
            <div className={`border-2 ${isTrashed ? 'border-slate-300 bg-slate-50 opacity-90' : 'border-slate-900 bg-white'} p-6 space-y-6 flex flex-col justify-between h-full font-sans`}>
                <div>
                    <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 border border-slate-300 bg-background flex items-center justify-center">
                                {icon}
                            </div>
                            <div>
                                <h4 className={`font-serif font-bold text-base ${isTrashed ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                                    {inv.name}
                                </h4>
                                <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block mt-0.5">
                                    {inv.symbol ? `${inv.symbol} • ` : ''}{inv.type.replace('_', ' ')}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            {isTrashed ? (
                                <button
                                    type="button"
                                    onClick={() => handleRestore(inv)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-900 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-300 hover:border-emerald-600 transition-colors cursor-pointer text-xs font-mono font-bold"
                                    title="Restore Investment"
                                    aria-label={`Restore ${inv.name}`}
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    <span>Restore</span>
                                </button>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => openBuyMoreModal(inv)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-slate-900 bg-emerald-50 hover:bg-emerald-600 hover:text-white border border-emerald-300 hover:border-emerald-600 transition-colors cursor-pointer text-xs font-mono font-bold"
                                        title="Record New Purchase Lot (Buy More)"
                                        aria-label={`Buy more ${inv.name}`}
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        <span>Buy</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => openEditModal(inv)}
                                        className="p-1.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-900 transition-colors cursor-pointer"
                                        title="Edit Investment"
                                        aria-label={`Edit ${inv.name}`}
                                    >
                                        <Edit2 className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(inv)}
                                        className="p-1.5 text-slate-500 hover:text-rose-700 border border-slate-200 hover:border-rose-700 transition-colors cursor-pointer"
                                        title="Delete Investment"
                                        aria-label={`Delete ${inv.name}`}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="my-6 grid grid-cols-2 gap-4">
                        <div>
                            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Current Value</span>
                            <div className="text-xl font-mono font-bold text-slate-900 tabular-nums">
                                {formatCurrency(inv.current_value)}
                            </div>
                        </div>

                        <div>
                            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-widest block">Capital Invested</span>
                            <div className="text-xl font-mono font-bold text-slate-600 tabular-nums">
                                {formatCurrency(inv.total_invested)}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex items-center justify-between font-mono text-xs">
                    <div className="flex items-center gap-1.5">
                        <span className={`border px-2 py-0.5 text-[10px] font-bold uppercase ${isPositive ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-rose-300 bg-rose-50 text-rose-800'}`}>
                            {isPositive ? '+' : ''}{pct.toFixed(2)}% P&L
                        </span>
                    </div>

                    {!isTrashed && (
                        <Link
                            href={cardShowHref}
                            className="text-slate-900 font-bold hover:underline inline-flex items-center gap-1"
                        >
                            <span>Inspect</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                    )}
                </div>
            </div>
        );
    };

    return (
        <AppLayout header="Asset Portfolio">
            <Head title="Asset Portfolio" />

            <div className="space-y-6 font-sans">
                {/* Header Title & Add CTA */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">PORTFOLIO ARCHITECTURE</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Investment Positions</h2>
                    </div>
                    <PrimaryButton
                        onClick={openAddModal}
                        className="w-full sm:w-auto justify-center"
                    >
                        <Plus className="h-4 w-4 mr-1" />
                        <span>Record Position</span>
                    </PrimaryButton>
                </div>

                {/* 4-KPI Portfolio Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 font-mono">
                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            OPEN PORTFOLIO VALUATION
                        </span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {formatCurrency(summary.total_current_value)}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            {investments.length} Active Open Positions
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            CAPITAL INVESTED
                        </span>
                        <p className="font-mono text-xl sm:text-3xl font-bold text-slate-900 tabular-nums truncate">
                            {formatCurrency(summary.total_invested)}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Open Capital Deployed
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            UNREALIZED P&L
                        </span>
                        <p className={`font-mono text-xl sm:text-3xl font-bold tabular-nums truncate ${(summary.unrealized_gain_loss ?? summary.total_gain_loss) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {(summary.unrealized_gain_loss ?? summary.total_gain_loss) >= 0 ? '+' : ''}{formatCurrency(summary.unrealized_gain_loss ?? summary.total_gain_loss)}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Open Position Return
                        </span>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-3.5 sm:p-5 space-y-1">
                        <span className="text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 block truncate">
                            REALIZED P&L
                        </span>
                        <p className={`font-mono text-xl sm:text-3xl font-bold tabular-nums truncate ${(summary.realized_gain_loss ?? 0) >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {(summary.realized_gain_loss ?? 0) >= 0 ? '+' : ''}{formatCurrency(summary.realized_gain_loss ?? 0)}
                        </p>
                        <span className="text-[10px] sm:text-xs font-mono text-slate-500 block truncate">
                            Closed Capital Gains
                        </span>
                    </div>
                </div>

                {/* Filter Tabs Bar */}
                <div className="border-b border-slate-200 pb-3">
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 font-mono text-xs scrollbar-none flex-nowrap">
                        {typeTabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setSelectedType(tab.key)}
                                aria-pressed={selectedType === tab.key}
                                className={`px-3 py-1.5 font-bold uppercase border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    selectedType === tab.key
                                        ? 'border-slate-900 bg-slate-900 text-white'
                                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                </div>

                {/* DataView Table & Grid */}
                <DataView<InvestmentItem>
                    data={filteredInvestments}
                    columns={columns}
                    cardRenderer={renderInvestmentCard}
                    keyExtractor={(inv) => inv.id}
                    subtitle="ASSET ALLOCATION ENGINE"
                    title="Investment Records"
                    searchable={true}
                    searchValue={searchQuery}
                    onSearchChange={setSearchQuery}
                    searchPlaceholder="Search asset name, ticker symbol..."
                    emptyMessage="No investment positions found matching criteria."
                    defaultView="list"
                />

                {/* Add/Edit Modal */}
                <Modal show={isModalOpen} onClose={closeModal} maxWidth="2xl">
                    <form onSubmit={handleSubmit} className="p-8 space-y-6 bg-white font-sans">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                            <div>
                                <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">POSITION REGISTRATION</span>
                                <h3 className="font-serif text-2xl font-bold text-slate-900">
                                    {editingInvestment ? 'Edit Investment Details' : 'Record New Investment'}
                                </h3>
                            </div>
                            <button type="button" onClick={closeModal} className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer" aria-label="Close modal">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        {editingInvestment && editingInvestment.account_id && (
                            <div className="p-3 bg-slate-100 border border-slate-300 font-mono text-xs text-slate-700 flex items-center gap-2">
                                <RotateCcw className="h-4 w-4 shrink-0 text-slate-600" />
                                <span>Automatic Ledger Sync Active: Editing Quantity or Buy Price will automatically adjust your linked account balance for the difference.</span>
                            </div>
                        )}

                        <div className="space-y-4 font-mono text-xs">
                            <div>
                                <InputLabel htmlFor="name" value="Asset Label / Name" />
                                <TextInput
                                    id="name"
                                    type="text"
                                    className="w-full mt-1"
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="e.g. Grameenphone Equities, 1-Year DBBL FDR, Bitcoin"
                                    required
                                />
                                <InputError message={errors.name} className="mt-1.5" />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <InputLabel htmlFor="type" value="Asset Category" />
                                    <SelectInput
                                        id="type"
                                        className="mt-1"
                                        value={data.type}
                                        onChange={(e) => setData('type', e.target.value)}
                                        options={INVESTMENT_TYPE_OPTIONS}
                                    />
                                    <InputError message={errors.type} className="mt-1.5" />
                                </div>

                                <div>
                                    <InputLabel htmlFor="symbol" value="Ticker Symbol (Optional)" />
                                    <TextInput
                                        id="symbol"
                                        type="text"
                                        className="w-full mt-1 uppercase"
                                        value={data.symbol}
                                        onChange={(e) => setData('symbol', e.target.value.toUpperCase())}
                                        placeholder="e.g. GP, BTC, AAPL"
                                    />
                                    <InputError message={errors.symbol} className="mt-1.5" />
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                <div>
                                    <InputLabel htmlFor="quantity" value="Quantity / Units" />
                                    <TextInput
                                        id="quantity"
                                        type="number"
                                        step="any"
                                        className="w-full mt-1"
                                        value={data.quantity}
                                        onChange={(e) => setData('quantity', e.target.value)}
                                        placeholder="1.0"
                                        required
                                    />
                                    <InputError message={errors.quantity} className="mt-1.5" />
                                </div>

                                <div>
                                    <InputLabel htmlFor="buy_price" value={`Buy Price (${baseCurrency})`} />
                                    <TextInput
                                        id="buy_price"
                                        type="number"
                                        step="any"
                                        className="w-full mt-1"
                                        value={data.buy_price}
                                        onChange={(e) => setData('buy_price', e.target.value)}
                                        placeholder="0.00"
                                        required
                                    />
                                    <InputError message={errors.buy_price} className="mt-1.5" />
                                </div>

                                <div>
                                    <InputLabel htmlFor="current_price" value={`Current Price (${baseCurrency})`} />
                                    <TextInput
                                        id="current_price"
                                        type="number"
                                        step="any"
                                        className="w-full mt-1"
                                        value={data.current_price}
                                        onChange={(e) => setData('current_price', e.target.value)}
                                        placeholder="0.00"
                                        required
                                    />
                                    <InputError message={errors.current_price} className="mt-1.5" />
                                </div>
                            </div>

                            {!editingInvestment && (
                                <div>
                                    <InputLabel htmlFor="account_id" value="Fund Purchase from Account (Optional)" />
                                    <SelectInput
                                        id="account_id"
                                        className="mt-1"
                                        value={data.account_id}
                                        onChange={(e) => setData('account_id', e.target.value)}
                                        options={accountOptions}
                                    />
                                    <span className="text-[11px] text-slate-500 font-sans mt-1 block">
                                        Selecting a liquid account will deduct the total invested capital from your balance via Ledger.
                                    </span>
                                    <InputError message={errors.account_id} className="mt-1.5" />
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <InputLabel htmlFor="purchase_date" value="Purchase Date" />
                                    <DatePicker
                                        id="purchase_date"
                                        value={data.purchase_date}
                                        onChange={(val) => setData('purchase_date', val)}
                                        placeholder="Select Purchase Date"
                                        className="w-full mt-1"
                                    />
                                    <InputError message={errors.purchase_date} className="mt-1.5" />
                                </div>

                                <div>
                                    <InputLabel htmlFor="maturity_date" value="Maturity Date (FDR/Bonds)" />
                                    <DatePicker
                                        id="maturity_date"
                                        value={data.maturity_date}
                                        onChange={(val) => setData('maturity_date', val)}
                                        placeholder="Select Maturity Date"
                                        className="w-full mt-1"
                                    />
                                    <InputError message={errors.maturity_date} className="mt-1.5" />
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3 font-mono text-xs">
                            <SecondaryButton type="button" onClick={closeModal}>
                                Cancel
                            </SecondaryButton>
                            <PrimaryButton type="submit" disabled={processing}>
                                {editingInvestment ? 'Save Changes' : 'Record Position'}
                            </PrimaryButton>
                        </div>
                    </form>
                </Modal>
            </div>
        </AppLayout>
    );
}
