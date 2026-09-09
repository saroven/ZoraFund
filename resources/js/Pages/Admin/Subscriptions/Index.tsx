import { useState, useEffect, useRef } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import {
    TrendingUp,
    Users as UsersIcon,
    DollarSign,
    RefreshCw,
    Shield,
    Plus,
    Award,
    CheckCircle2,
    XCircle,
} from 'lucide-react';
import { Dialog, DialogPanel, DialogTitle, DialogBackdrop } from '@headlessui/react';
import DataView, { Column } from '@/Components/DataView';
import { WidgetShell, WidgetRow } from '@/Components/Dashboard/WidgetParts';
import { AdminKpi, StatusBadge } from '@/Components/Admin/AdminWidgets';

interface Plan {
    id: number;
    name: string;
    slug: string;
    price: number;
    currency: string;
    billing_period: string;
    entitlements: Record<string, any> | null;
    is_active: boolean;
    is_default: boolean;
}

interface Subscription {
    id: number;
    user_id: string;
    plan_id: number;
    status: string;
    gateway: string;
    grant_reason: string | null;
    starts_at: string;
    canceled_at: string | null;
    plan?: Plan;
}

interface SubscriberUser {
    id: string;
    name: string;
    email: string;
    created_at: string;
    active_subscription?: Subscription | null;
    subscriptions?: Subscription[];
}

interface PaginatedData<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    links: { url: string | null; label: string; active: boolean }[];
}

interface FinancialMetrics {
    mrr: number;
    arr: number;
    arpu: number;
    churn_rate: number;
    active_subscribers_count: number;
    canceled_last_30_days: number;
    currency: string;
}

interface PageProps {
    metrics: FinancialMetrics;
    plans: Plan[];
    subscribers: PaginatedData<SubscriberUser>;
    filters: { search?: string; plan?: string };
}

export default function SubscriptionsIndex({ metrics, plans, subscribers, filters }: PageProps) {
    const [search, setSearch] = useState(filters.search || '');
    const [selectedPlanFilter, setSelectedPlanFilter] = useState(filters.plan || '');
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (searchTimer.current) clearTimeout(searchTimer.current);
        };
    }, []);

    // Grant Plan Modal State
    const [grantModalOpen, setGrantModalOpen] = useState(false);
    const [selectedUserForGrant, setSelectedUserForGrant] = useState<SubscriberUser | null>(null);

    const grantForm = useForm({
        user_id: '',
        plan_id: plans[0]?.id || '',
        grant_reason: '',
    });

    // Create Plan Modal State
    const [createPlanModalOpen, setCreatePlanModalOpen] = useState(false);
    const createPlanForm = useForm({
        name: '',
        slug: '',
        price: '9.99',
        billing_period: 'monthly',
        is_active: true,
        is_default: false,
        entitlements: {
            max_accounts: 5,
            max_goals: 5,
            max_budgets: 3,
            ai_insights_enabled: true,
            report_exports_enabled: true,
        },
    });

    const pushFilters = (nextSearch: string, nextPlan: string) => {
        router.get(
            route('admin.subscriptions.index'),
            { search: nextSearch || undefined, plan: nextPlan || undefined },
            { preserveState: true, replace: true }
        );
    };

    const handleSearch = (query: string) => {
        setSearch(query);
        if (searchTimer.current) clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => pushFilters(query, selectedPlanFilter), 400);
    };

    const handlePlanFilterChange = (planSlug: string) => {
        setSelectedPlanFilter(planSlug);
        if (searchTimer.current) clearTimeout(searchTimer.current);
        pushFilters(search, planSlug);
    };

    const openGrantModal = (user: SubscriberUser) => {
        setSelectedUserForGrant(user);
        grantForm.setData({
            user_id: user.id,
            plan_id: user.active_subscription?.plan_id || plans[0]?.id || '',
            grant_reason: '',
        });
        grantForm.clearErrors();
        setGrantModalOpen(true);
    };

    const handleGrantSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        grantForm.post(route('admin.subscriptions.grant'), {
            onSuccess: () => {
                setGrantModalOpen(false);
                grantForm.reset();
            },
        });
    };

    const handleCreatePlanSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createPlanForm.post(route('admin.subscriptions.plans.store'), {
            onSuccess: () => {
                setCreatePlanModalOpen(false);
                createPlanForm.reset();
            },
        });
    };

    const planBadge = (user: SubscriberUser) => {
        const plan = user.active_subscription?.plan;
        if (!plan) return <StatusBadge tone="suspended">No Plan Assigned</StatusBadge>;
        return (
            <StatusBadge tone="neutral">
                {plan.name} (${Number(plan.price ?? 0).toFixed(2)})
            </StatusBadge>
        );
    };

    const statusBadge = (user: SubscriberUser) => (
        <StatusBadge tone={user.active_subscription?.status === 'active' ? 'active' : 'deleted'}>
            {user.active_subscription?.status || 'inactive'}
        </StatusBadge>
    );

    const grantButton = (user: SubscriberUser, compact = false) => (
        <button
            onClick={() => openGrantModal(user)}
            className={`${compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-xs'} bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer`}
        >
            Grant Plan Override
        </button>
    );

    const subscriberColumns: Column<SubscriberUser>[] = [
        {
            key: 'user',
            header: 'User Details',
            render: (user) => (
                <div>
                    <div className="font-bold text-slate-900">{user.name}</div>
                    <div className="font-mono text-[11px] text-slate-500">{user.email}</div>
                </div>
            ),
        },
        {
            key: 'plan',
            header: 'Active Plan Tier',
            render: (user) => planBadge(user),
        },
        {
            key: 'status',
            header: 'Status & Gateway',
            render: (user) => (
                <div className="flex items-center gap-1.5 font-mono">
                    {statusBadge(user)}
                    <span className="text-[10px] text-slate-400 uppercase">
                        ({user.active_subscription?.gateway || 'none'})
                    </span>
                </div>
            ),
        },
        {
            key: 'grant',
            header: 'Grant Reason / Active Since',
            render: (user) => (
                <div>
                    <div className="text-slate-700 text-xs italic">
                        {user.active_subscription?.grant_reason || 'Standard assignment'}
                    </div>
                    {user.active_subscription?.starts_at && (
                        <div className="font-mono text-[10px] text-slate-400">
                            Since {new Date(user.active_subscription.starts_at).toLocaleDateString()}
                        </div>
                    )}
                </div>
            ),
        },
        {
            key: 'actions',
            header: 'Actions',
            align: 'right',
            render: (user) => <div className="flex justify-end">{grantButton(user, true)}</div>,
        },
    ];

    const renderSubscriberCard = (user: SubscriberUser) => (
        <WidgetShell eyebrow="SUBSCRIBER" title={user.name} actionNode={planBadge(user)}>
            <div className="space-y-3">
                <WidgetRow
                    icon={UsersIcon}
                    label={user.email}
                    meta={`Gateway: ${user.active_subscription?.gateway || 'none'}`}
                    value={user.active_subscription?.status || 'inactive'}
                    valueTone={user.active_subscription?.status === 'active' ? 'text-emerald-800' : 'text-rose-800'}
                />
                <WidgetRow
                    icon={Award}
                    label={user.active_subscription?.grant_reason || 'Standard assignment'}
                    meta={
                        user.active_subscription?.starts_at
                            ? `Since ${new Date(user.active_subscription.starts_at).toLocaleDateString()}`
                            : 'No active subscription'
                    }
                    value={`$${Number(user.active_subscription?.plan?.price ?? 0).toFixed(2)}`}
                />
                <div className="pt-3 border-t border-slate-200 flex justify-end">{grantButton(user)}</div>
            </div>
        </WidgetShell>
    );

    return (
        <AdminLayout header="SaaS Subscriptions & Entitlement Management">
            <Head title="Admin - Subscriptions & Plans" />

            <div className="space-y-8 font-sans">
                {/* 1. Header Banner */}
                <div className="bg-slate-900 text-white p-6 sm:p-8 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div className="space-y-2">
                        <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-widest bg-emerald-400 text-slate-900">
                                REVENUE OPS
                            </span>
                            <span className="text-xs font-mono text-slate-400 uppercase tracking-widest">
                                SINGLE CURRENCY USD AUDIT
                            </span>
                        </div>
                        <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
                            Subscription & Plan Governance
                        </h2>
                        <p className="text-sm font-sans text-slate-300 max-w-2xl">
                            Monitor real-time SaaS recurring revenue metrics, manage plan tier entitlements, and execute administrative plan overrides with mandatory audit logging.
                        </p>
                    </div>

                    <button
                        onClick={() => setCreatePlanModalOpen(true)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-mono text-xs font-bold uppercase tracking-wider transition-colors border border-emerald-400 cursor-pointer shrink-0"
                    >
                        <Plus className="h-4 w-4" />
                        <span>Create New Plan Tier</span>
                    </button>
                </div>

                {/* 2. Financial Metrics Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                    <AdminKpi
                        label="Monthly Recurring (MRR)"
                        value={`$${metrics.mrr.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                        sub="Active monthly subscriptions total"
                        icon={DollarSign}
                    />
                    <AdminKpi
                        label="Annualized Revenue (ARR)"
                        value={`$${metrics.arr.toLocaleString('en-US', { minimumFractionDigits: 2 })}`}
                        sub="Run-rate projection (MRR × 12)"
                        icon={TrendingUp}
                    />
                    <AdminKpi
                        label="Avg Rev / User (ARPU)"
                        value={`$${metrics.arpu.toFixed(2)}`}
                        sub={`Across ${metrics.active_subscribers_count} active user(s)`}
                        icon={UsersIcon}
                    />
                    <AdminKpi
                        label="Trailing 30D Churn"
                        value={`${metrics.churn_rate}%`}
                        sub={`${metrics.canceled_last_30_days} canceled in past 30 days`}
                        icon={RefreshCw}
                        valueTone={metrics.churn_rate > 0 ? 'text-rose-800' : 'text-slate-900'}
                    />
                </div>

                {/* 3. Plan Tiers & Entitlements Matrix */}
                <div className="bg-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] p-6 space-y-6">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div>
                            <h3 className="font-serif text-lg font-bold text-slate-900">Plan Tiers & Entitlements</h3>
                            <p className="text-xs text-slate-500 font-mono">Available tiers and entitlement limits configured in system</p>
                        </div>
                        <span className="px-2.5 py-1 text-xs font-mono font-bold uppercase bg-slate-100 text-slate-700 border border-slate-300">
                            {plans.length} Tiers Defined
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {plans.map((plan) => {
                            const ent = plan.entitlements || {};
                            const limits = [
                                {
                                    label: 'Liquid Accounts',
                                    value: ent.max_accounts === -1 ? 'Unlimited' : String(ent.max_accounts ?? 3),
                                },
                                {
                                    label: 'Savings Goals',
                                    value: ent.max_goals === -1 ? 'Unlimited' : String(ent.max_goals ?? 3),
                                },
                                {
                                    label: 'Category Budgets',
                                    value: ent.max_budgets === -1 ? 'Unlimited' : String(ent.max_budgets ?? 2),
                                },
                            ];
                            const features = [
                                { label: 'AI Health Insights', enabled: !!ent.ai_insights_enabled },
                                { label: 'Report PDF/CSV Exports', enabled: !!ent.report_exports_enabled },
                            ];
                            return (
                                <div
                                    key={plan.id}
                                    className={`border-2 bg-white flex flex-col ${
                                        plan.is_default ? 'border-emerald-700' : 'border-slate-900'
                                    }`}
                                >
                                    {/* Tier header */}
                                    <div className="px-5 pt-5 pb-4 border-b border-slate-200">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                                                {plan.billing_period} billing
                                            </span>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                {plan.is_default && <StatusBadge tone="active">DEFAULT</StatusBadge>}
                                                <StatusBadge tone={plan.is_active ? 'neutral' : 'deleted'}>
                                                    {plan.is_active ? 'ACTIVE' : 'INACTIVE'}
                                                </StatusBadge>
                                            </div>
                                        </div>
                                        <h4 className="font-serif text-xl font-bold text-slate-900 mt-1.5">{plan.name}</h4>
                                        <p className="font-mono text-[11px] text-slate-400 mt-0.5">/{plan.slug}</p>
                                    </div>

                                    {/* Price hero */}
                                    <div className="px-5 py-5 border-b border-slate-200 bg-slate-50/60">
                                        <div className="flex items-baseline gap-1.5">
                                            <span className="font-mono text-4xl font-bold text-slate-900 tabular-nums tracking-tight">
                                                ${Number(plan.price ?? 0).toFixed(2)}
                                            </span>
                                            <span className="font-mono text-xs text-slate-500 uppercase">
                                                / {plan.billing_period}
                                            </span>
                                        </div>
                                    </div>

                                    {/* Entitlements */}
                                    <div className="px-5 py-4 space-y-0 font-mono text-xs flex-1">
                                        {limits.map((item) => (
                                            <div key={item.label} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                                                <span className="text-slate-500">{item.label}</span>
                                                <span className="font-bold text-slate-900 tabular-nums">{item.value}</span>
                                            </div>
                                        ))}
                                        {features.map((item) => (
                                            <div key={item.label} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                                                <span className="text-slate-500">{item.label}</span>
                                                <span className={`inline-flex items-center gap-1 font-bold ${item.enabled ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                    {item.enabled ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                                                    {item.enabled ? 'Included' : 'Excluded'}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* 4. Subscriber Directory */}
                <DataView<SubscriberUser>
                    data={subscribers.data}
                    columns={subscriberColumns}
                    cardRenderer={renderSubscriberCard}
                    keyExtractor={(u) => u.id}
                    title="Subscriber Directory & Active Subscriptions"
                    subtitle="MANAGE PLANS & OVERRIDE GRANTS"
                    searchable={true}
                    searchValue={search}
                    onSearchChange={handleSearch}
                    searchPlaceholder="Search name or email..."
                    emptyMessage="No subscribers found matching your criteria."
                    pagination={{
                        current_page: subscribers.current_page,
                        last_page: subscribers.last_page,
                        links: subscribers.links,
                    }}
                    defaultView="list"
                    headerActions={
                        <select
                            value={selectedPlanFilter}
                            onChange={(e) => handlePlanFilterChange(e.target.value)}
                            className="px-3 py-1.5 border border-slate-300 text-xs font-mono focus:border-slate-900 focus:outline-hidden bg-white"
                            aria-label="Filter by plan tier"
                        >
                            <option value="">All Tiers</option>
                            {plans.map((p) => (
                                <option key={p.slug} value={p.slug}>
                                    {p.name}
                                </option>
                            ))}
                        </select>
                    }
                />

                {/* Grant Plan Override Modal */}
                <Dialog open={grantModalOpen} onClose={() => setGrantModalOpen(false)} className="relative z-50">
                    <DialogBackdrop className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" />
                    <div className="fixed inset-0 overflow-y-auto p-4 sm:p-6 flex items-center justify-center">
                        <DialogPanel className="bg-white border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] max-w-lg w-full p-6 space-y-6">
                            <DialogTitle className="font-serif text-xl font-bold text-slate-900 border-b border-slate-200 pb-3 flex items-center gap-2">
                                <Shield className="h-5 w-5 text-emerald-600" />
                                Grant Plan Override
                            </DialogTitle>

                            {selectedUserForGrant && (
                                <div className="p-3 bg-slate-100 border border-slate-300 font-mono text-xs space-y-1">
                                    <div><span className="text-slate-500 uppercase">Target User:</span> <strong className="text-slate-900">{selectedUserForGrant.name}</strong></div>
                                    <div><span className="text-slate-500 uppercase">Email:</span> {selectedUserForGrant.email}</div>
                                    <div><span className="text-slate-500 uppercase">Current Tier:</span> {selectedUserForGrant.active_subscription?.plan?.name || 'None'}</div>
                                </div>
                            )}

                            <form onSubmit={handleGrantSubmit} className="space-y-4 font-sans text-xs">
                                <div className="space-y-1.5">
                                    <label className="font-mono font-bold uppercase tracking-wider text-slate-700 block">
                                        Select Target Subscription Plan Tier <span className="text-rose-500">*</span>
                                    </label>
                                    <select
                                        value={grantForm.data.plan_id}
                                        onChange={(e) => grantForm.setData('plan_id', Number(e.target.value))}
                                        className="w-full px-3 py-2 border border-slate-300 font-mono text-xs focus:border-slate-900 focus:outline-hidden"
                                    >
                                        {plans.map((plan) => (
                                            <option key={plan.id} value={plan.id}>
                                                {plan.name} — ${Number(plan.price ?? 0).toFixed(2)} ({plan.billing_period})
                                            </option>
                                        ))}
                                    </select>
                                    {grantForm.errors.plan_id && (
                                        <p className="text-rose-600 font-mono text-[11px]">{grantForm.errors.plan_id}</p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label className="font-mono font-bold uppercase tracking-wider text-slate-700 block">
                                        Mandatory Grant Reason / Justification <span className="text-rose-500">*</span>
                                    </label>
                                    <textarea
                                        rows={3}
                                        placeholder="Specify administrative rationale (e.g. VIP promo upgrade, VIP partner status, manual test override)..."
                                        value={grantForm.data.grant_reason}
                                        onChange={(e) => grantForm.setData('grant_reason', e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 font-mono text-xs focus:border-slate-900 focus:outline-hidden"
                                        required
                                    />
                                    {grantForm.errors.grant_reason && (
                                        <p className="text-rose-600 font-mono text-[11px]">{grantForm.errors.grant_reason}</p>
                                    )}
                                </div>

                                <div className="pt-4 border-t border-slate-200 flex justify-end gap-3 font-mono">
                                    <button
                                        type="button"
                                        onClick={() => setGrantModalOpen(false)}
                                        className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold uppercase cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={grantForm.processing}
                                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                                    >
                                        {grantForm.processing ? 'Granting Plan...' : 'Execute Override Grant'}
                                    </button>
                                </div>
                            </form>
                        </DialogPanel>
                    </div>
                </Dialog>

                {/* Create Plan Tier Modal */}
                <Dialog open={createPlanModalOpen} onClose={() => setCreatePlanModalOpen(false)} className="relative z-50">
                    <DialogBackdrop className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" />
                    <div className="fixed inset-0 overflow-y-auto p-4 sm:p-6 flex items-center justify-center">
                        <DialogPanel className="bg-white border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] max-w-xl w-full p-6 space-y-6">
                            <DialogTitle className="font-serif text-xl font-bold text-slate-900 border-b border-slate-200 pb-3 flex items-center gap-2">
                                <Plus className="h-5 w-5 text-emerald-600" />
                                Create New Plan Tier
                            </DialogTitle>

                            <form onSubmit={handleCreatePlanSubmit} className="space-y-4 font-sans text-xs">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="font-mono font-bold uppercase text-slate-700 block">
                                            Plan Name <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Pro Plus"
                                            value={createPlanForm.data.name}
                                            onChange={(e) => {
                                                const name = e.target.value;
                                                const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                                                // Never overwrite a valid manual slug with an empty auto-slug.
                                                createPlanForm.setData({
                                                    ...createPlanForm.data,
                                                    name,
                                                    slug: slug || createPlanForm.data.slug,
                                                });
                                            }}
                                            className="w-full px-3 py-2 border border-slate-300 font-mono focus:border-slate-900 focus:outline-hidden"
                                            required
                                        />
                                        {createPlanForm.errors.name && (
                                            <p className="text-rose-600 font-mono text-[11px]">{createPlanForm.errors.name}</p>
                                        )}
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="font-mono font-bold uppercase text-slate-700 block">
                                            Slug Identifier <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g. pro-plus"
                                            value={createPlanForm.data.slug}
                                            onChange={(e) => createPlanForm.setData('slug', e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-300 font-mono focus:border-slate-900 focus:outline-hidden"
                                            required
                                        />
                                        {createPlanForm.errors.slug && (
                                            <p className="text-rose-600 font-mono text-[11px]">{createPlanForm.errors.slug}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label className="font-mono font-bold uppercase text-slate-700 block">
                                            Price (USD) <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={createPlanForm.data.price}
                                            onChange={(e) => createPlanForm.setData('price', e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-300 font-mono focus:border-slate-900 focus:outline-hidden"
                                            required
                                        />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label className="font-mono font-bold uppercase text-slate-700 block">
                                            Billing Cycle
                                        </label>
                                        <select
                                            value={createPlanForm.data.billing_period}
                                            onChange={(e) => createPlanForm.setData('billing_period', e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-300 font-mono focus:border-slate-900 focus:outline-hidden"
                                        >
                                            <option value="monthly">Monthly</option>
                                            <option value="yearly">Yearly</option>
                                            <option value="lifetime">Lifetime</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="border-t border-b border-slate-200 py-3 space-y-3">
                                    <span className="font-mono font-bold uppercase tracking-wider text-slate-800 block">
                                        Entitlement Limits (-1 = Unlimited)
                                    </span>

                                    <div className="grid grid-cols-3 gap-3">
                                        <div>
                                            <label className="font-mono text-[11px] text-slate-600 block">Accounts Limit</label>
                                            <input
                                                type="number"
                                                value={createPlanForm.data.entitlements.max_accounts}
                                                onChange={(e) =>
                                                    createPlanForm.setData('entitlements', {
                                                        ...createPlanForm.data.entitlements,
                                                        max_accounts: parseInt(e.target.value) || -1,
                                                    })
                                                }
                                                className="w-full px-2 py-1 border border-slate-300 font-mono text-xs"
                                            />
                                        </div>
                                        <div>
                                            <label className="font-mono text-[11px] text-slate-600 block">Goals Limit</label>
                                            <input
                                                type="number"
                                                value={createPlanForm.data.entitlements.max_goals}
                                                onChange={(e) =>
                                                    createPlanForm.setData('entitlements', {
                                                        ...createPlanForm.data.entitlements,
                                                        max_goals: parseInt(e.target.value) || -1,
                                                    })
                                                }
                                                className="w-full px-2 py-1 border border-slate-300 font-mono text-xs"
                                            />
                                        </div>
                                        <div>
                                            <label className="font-mono text-[11px] text-slate-600 block">Budgets Limit</label>
                                            <input
                                                type="number"
                                                value={createPlanForm.data.entitlements.max_budgets}
                                                onChange={(e) =>
                                                    createPlanForm.setData('entitlements', {
                                                        ...createPlanForm.data.entitlements,
                                                        max_budgets: parseInt(e.target.value) || -1,
                                                    })
                                                }
                                                className="w-full px-2 py-1 border border-slate-300 font-mono text-xs"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-6 pt-2 font-mono text-xs">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={createPlanForm.data.entitlements.ai_insights_enabled}
                                                onChange={(e) =>
                                                    createPlanForm.setData('entitlements', {
                                                        ...createPlanForm.data.entitlements,
                                                        ai_insights_enabled: e.target.checked,
                                                    })
                                                }
                                            />
                                            <span>Enable AI Insights</span>
                                        </label>

                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={createPlanForm.data.entitlements.report_exports_enabled}
                                                onChange={(e) =>
                                                    createPlanForm.setData('entitlements', {
                                                        ...createPlanForm.data.entitlements,
                                                        report_exports_enabled: e.target.checked,
                                                    })
                                                }
                                            />
                                            <span>Enable Report Exports</span>
                                        </label>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-slate-200 flex justify-end gap-3 font-mono">
                                    <button
                                        type="button"
                                        onClick={() => setCreatePlanModalOpen(false)}
                                        className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold uppercase cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={createPlanForm.processing}
                                        className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                                    >
                                        {createPlanForm.processing ? 'Saving...' : 'Create Plan Tier'}
                                    </button>
                                </div>
                            </form>
                        </DialogPanel>
                    </div>
                </Dialog>
            </div>
        </AdminLayout>
    );
}
