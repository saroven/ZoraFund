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
    Pencil,
    Power,
    Ban,
    Trash2,
} from 'lucide-react';
import { Dialog, DialogPanel, DialogTitle, DialogBackdrop } from '@headlessui/react';
import DataView, { Column } from '@/Components/DataView';
import InputError from '@/Components/InputError';
import { WidgetShell, WidgetRow } from '@/Components/Dashboard/WidgetParts';
import { AdminKpi, StatusBadge } from '@/Components/Admin/AdminWidgets';

const parseLimitInput = (value: string): number => {
    const parsed = parseInt(value, 10);
    return Number.isNaN(parsed) ? -1 : parsed;
};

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
    active_subscribers_count?: number;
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
    is_suspended?: boolean;
    deleted_at?: string | null;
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

    const [grantModalOpen, setGrantModalOpen] = useState(false);
    const [selectedUserForGrant, setSelectedUserForGrant] = useState<SubscriberUser | null>(null);

    const grantForm = useForm({
        user_id: '',
        plan_id: plans.find((p) => p.is_active)?.id || '',
        grant_reason: '',
    });

    const [planModalOpen, setPlanModalOpen] = useState(false);
    const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
    const planForm = useForm({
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

    const openCreatePlanModal = () => {
        setEditingPlan(null);
        planForm.setData({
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
        planForm.clearErrors();
        setPlanModalOpen(true);
    };

    const openEditPlanModal = (plan: Plan) => {
        const ent = plan.entitlements || {};
        setEditingPlan(plan);
        planForm.setData({
            name: plan.name,
            slug: plan.slug,
            price: String(plan.price ?? 0),
            billing_period: plan.billing_period,
            is_active: plan.is_active,
            is_default: plan.is_default,
            entitlements: {
                max_accounts: ent.max_accounts ?? 5,
                max_goals: ent.max_goals ?? 5,
                max_budgets: ent.max_budgets ?? 3,
                ai_insights_enabled: !!ent.ai_insights_enabled,
                report_exports_enabled: !!ent.report_exports_enabled,
            },
        });
        planForm.clearErrors();
        setPlanModalOpen(true);
    };

    const [cancelTarget, setCancelTarget] = useState<SubscriberUser | null>(null);
    const cancelForm = useForm({ cancel_reason: '' });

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
        const currentId = user.active_subscription?.plan_id;
        const currentActive = plans.some((p) => p.id === currentId && p.is_active);
        grantForm.setData({
            user_id: user.id,
            // Never preselect a deactivated tier (stale plan_id fails validation).
            plan_id: currentActive ? currentId : plans.find((p) => p.is_active)?.id || '',
            grant_reason: '',
        });
        grantForm.clearErrors();
        setGrantModalOpen(true);
    };

    // Inactive tiers can't be granted — but keep the preselected one visible if stale.
    const grantablePlans = plans.filter((p) => p.is_active || String(p.id) === String(grantForm.data.plan_id));

    const handleGrantSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        grantForm.post(route('admin.subscriptions.grant'), {
            onSuccess: () => {
                setGrantModalOpen(false);
                grantForm.reset();
            },
        });
    };

    const handlePlanSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (editingPlan) {
            planForm.patch(route('admin.subscriptions.plans.update', editingPlan.id), {
                onSuccess: () => {
                    setPlanModalOpen(false);
                    setEditingPlan(null);
                },
            });
        } else {
            planForm.post(route('admin.subscriptions.plans.store'), {
                onSuccess: () => {
                    setPlanModalOpen(false);
                    planForm.reset();
                },
            });
        }
    };

    const handleTogglePlanActive = (plan: Plan) => {
        const action = plan.is_active ? 'deactivate' : 'activate';
        if (!confirm(`Are you sure you want to ${action} the "${plan.name}" tier?`)) return;
        router.patch(route('admin.subscriptions.plans.toggle-active', plan.id), {}, { preserveScroll: true });
    };

    const handleDeletePlan = (plan: Plan) => {
        if (plan.is_default) {
            alert(`"${plan.name}" is the default plan and cannot be deleted. Assign a new default first.`);
            return;
        }
        if (!confirm(`Permanently delete the "${plan.name}" tier? Only plans with no subscription history can be removed.`)) return;
        router.delete(route('admin.subscriptions.plans.destroy', plan.id), {
            preserveScroll: true,
            onError: (errors) => {
                const message = Object.values(errors).flat().join('\n');
                alert(message || 'The plan could not be deleted.');
            },
        });
    };

    const handleCancelSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const subId = cancelTarget?.active_subscription?.id;
        if (!subId) return;
        cancelForm.post(route('admin.subscriptions.cancel', subId), {
            onSuccess: () => {
                setCancelTarget(null);
                cancelForm.reset();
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
            className={`${compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1 text-xs'} bg-slate-900 hover:bg-slate-800 text-white font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer inline-flex items-center gap-1.5`}
        >
            <Award className="h-3 w-3" />
            Grant Plan Override
        </button>
    );

    const subscriberColumns: Column<SubscriberUser>[] = [
        {
            key: 'user',
            header: 'User Details',
            render: (user) => (
                <div>
                    <div className="flex items-center gap-2">
                        <div className="font-bold text-slate-900">{user.name}</div>
                        {user.deleted_at ? (
                            <StatusBadge tone="deleted">Deleted</StatusBadge>
                        ) : user.is_suspended ? (
                            <StatusBadge tone="suspended">Suspended</StatusBadge>
                        ) : null}
                    </div>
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
            render: (user) => (
                <div className="flex justify-end gap-1.5">
                    {user.active_subscription?.status === 'active' && (
                        <button
                            onClick={() => {
                                setCancelTarget(user);
                                cancelForm.reset();
                                cancelForm.clearErrors();
                            }}
                            className="px-2.5 py-1 text-[11px] font-mono font-bold uppercase border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-800 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1"
                        >
                            <Ban className="h-3 w-3" />
                            Cancel
                        </button>
                    )}
                    {grantButton(user, true)}
                </div>
            ),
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
                <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
                    {user.active_subscription?.status === 'active' && (
                        <button
                            onClick={() => {
                                setCancelTarget(user);
                                cancelForm.reset();
                                cancelForm.clearErrors();
                            }}
                            className="px-3 py-1 text-xs font-mono font-bold uppercase border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-800 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                        >
                            <Ban className="h-3 w-3" />
                            Cancel
                        </button>
                    )}
                    {grantButton(user)}
                </div>
            </div>
        </WidgetShell>
    );

    return (
        <AdminLayout header="SaaS Subscriptions & Entitlement Management">
            <Head title="Admin - Subscriptions & Plans" />

            <div className="space-y-8 font-sans">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">REVENUE OPERATIONS</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Subscription & Plan Governance</h2>
                    </div>
                    <button
                        onClick={() => openCreatePlanModal()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-mono text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer shrink-0"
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

                    {plans.length === 0 ? (
                        <div className="border-2 border-dashed border-slate-300 p-10 text-center font-mono text-xs text-slate-500">
                            No subscription plan tiers configured yet.
                        </div>
                    ) : (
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
                                        <p className="font-mono text-[11px] text-slate-400 mt-0.5">
                                            /{plan.slug} · {plan.active_subscribers_count ?? 0} active subscriber{(plan.active_subscribers_count ?? 0) === 1 ? '' : 's'}
                                        </p>
                                    </div>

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

                                    <div className="px-5 py-3 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2 font-mono">
                                        <button
                                            type="button"
                                            onClick={() => openEditPlanModal(plan)}
                                            className="px-3 py-1 text-xs font-bold uppercase border border-slate-300 text-slate-900 bg-white hover:bg-slate-900 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                                        >
                                            <Pencil className="h-3 w-3" />
                                            Edit
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleTogglePlanActive(plan)}
                                            className={`px-3 py-1 text-xs font-bold uppercase border transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                                                plan.is_active
                                                    ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-900 hover:text-white'
                                                    : 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-900 hover:text-white'
                                            }`}
                                        >
                                            <Power className="h-3 w-3" />
                                            {plan.is_active ? 'Deactivate' : 'Activate'}
                                        </button>
                                        {!plan.is_default && (
                                            <button
                                                type="button"
                                                onClick={() => handleDeletePlan(plan)}
                                                className="px-3 py-1 text-xs font-bold uppercase border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-800 hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1.5"
                                                title="Permanently delete this tier"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                                Delete
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                    )}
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
                                {grantForm.errors.user_id && (
                                    <p className="p-3 bg-rose-50 border border-rose-300 text-rose-800 font-mono text-[11px] font-bold">
                                        {grantForm.errors.user_id}
                                    </p>
                                )}
                                <div className="space-y-1.5">
                                    <label htmlFor="grant-plan-id" className="font-mono font-bold uppercase tracking-wider text-slate-700 block">
                                        Select Target Subscription Plan Tier <span className="text-rose-500">*</span>
                                    </label>
                                    <select
                                        id="grant-plan-id"
                                        value={grantForm.data.plan_id}
                                        onChange={(e) => grantForm.setData('plan_id', Number(e.target.value))}
                                        className="w-full px-3 py-2 border border-slate-300 font-mono text-xs focus:border-slate-900 focus:outline-hidden"
                                    >
                                        {grantablePlans.map((plan) => (
                                            <option key={plan.id} value={plan.id} disabled={!plan.is_active}>
                                                {plan.name} — ${Number(plan.price ?? 0).toFixed(2)} ({plan.billing_period}){!plan.is_active ? ' [DEACTIVATED]' : ''}
                                            </option>
                                        ))}
                                    </select>
                                    {grantForm.errors.plan_id && (
                                        <p className="text-rose-600 font-mono text-[11px]">{grantForm.errors.plan_id}</p>
                                    )}
                                </div>

                                <div className="space-y-1.5">
                                    <label htmlFor="grant-reason" className="font-mono font-bold uppercase tracking-wider text-slate-700 block">
                                        Mandatory Grant Reason / Justification <span className="text-rose-500">*</span>
                                    </label>
                                    <textarea
                                        id="grant-reason"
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

                {/* Cancel Subscription Modal */}
                <Dialog open={!!cancelTarget} onClose={() => setCancelTarget(null)} className="relative z-50">
                    <DialogBackdrop className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" />
                    <div className="fixed inset-0 overflow-y-auto p-4 sm:p-6 flex items-center justify-center">
                        <DialogPanel className="bg-white border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] max-w-lg w-full p-6 space-y-6">
                            <DialogTitle className="font-serif text-xl font-bold text-slate-900 border-b border-slate-200 pb-3">
                                Cancel Active Subscription
                            </DialogTitle>

                            {cancelTarget && (
                                <div className="p-3 bg-slate-100 border border-slate-300 font-mono text-xs space-y-1">
                                    <div><span className="text-slate-500 uppercase">Target User:</span> <strong className="text-slate-900">{cancelTarget.name}</strong> ({cancelTarget.email})</div>
                                    <div><span className="text-slate-500 uppercase">Current Tier:</span> {cancelTarget.active_subscription?.plan?.name || 'None'}</div>
                                </div>
                            )}

                            <p className="text-xs text-slate-600 font-sans">
                                The subscription ends immediately and the user drops to free-baseline access.
                                This is logged with your reason.
                            </p>

                            <form onSubmit={handleCancelSubmit} className="space-y-4 font-sans text-xs">
                                {(cancelForm.errors as any).subscription && (
                                    <p className="p-3 bg-rose-50 border border-rose-300 text-rose-800 font-mono text-[11px] font-bold">
                                        {(cancelForm.errors as any).subscription}
                                    </p>
                                )}
                                <div className="space-y-1.5">
                                    <label htmlFor="cancel-reason" className="font-mono font-bold uppercase tracking-wider text-slate-700 block">
                                        Mandatory Cancel Reason <span className="text-rose-500">*</span>
                                    </label>
                                    <textarea
                                        id="cancel-reason"
                                        rows={3}
                                        placeholder="e.g. Fraud review, user request #1234, duplicate account..."
                                        value={cancelForm.data.cancel_reason}
                                        onChange={(e) => cancelForm.setData('cancel_reason', e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 font-mono text-xs focus:border-slate-900 focus:outline-hidden"
                                        required
                                    />
                                    {cancelForm.errors.cancel_reason && (
                                        <p className="text-rose-600 font-mono text-[11px]">{cancelForm.errors.cancel_reason}</p>
                                    )}
                                </div>

                                <div className="pt-4 border-t border-slate-200 flex justify-end gap-3 font-mono">
                                    <button
                                        type="button"
                                        onClick={() => setCancelTarget(null)}
                                        className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold uppercase cursor-pointer"
                                    >
                                        Keep Active
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={cancelForm.processing}
                                        className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                                    >
                                        {cancelForm.processing ? 'Canceling...' : 'Confirm Cancel'}
                                    </button>
                                </div>
                            </form>
                        </DialogPanel>
                    </div>
                </Dialog>

                {/* Create/Edit Plan Tier Modal */}
                <Dialog open={planModalOpen} onClose={() => setPlanModalOpen(false)} className="relative z-50">
                    <DialogBackdrop className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity" />
                    <div className="fixed inset-0 overflow-y-auto p-4 sm:p-6 flex items-center justify-center">
                        <DialogPanel className="bg-white border-2 border-slate-900 shadow-[3px_3px_0px_0px_rgba(15,23,42,1)] max-w-xl w-full p-6 space-y-6">
                            <DialogTitle className="font-serif text-xl font-bold text-slate-900 border-b border-slate-200 pb-3 flex items-center gap-2">
                                <Plus className="h-5 w-5 text-emerald-600" />
                                {editingPlan ? `Edit Plan Tier — ${editingPlan.name}` : 'Create New Plan Tier'}
                            </DialogTitle>

                            {editingPlan && (
                                <p className="p-3 bg-amber-50 border border-amber-300 text-amber-900 font-mono text-[11px]">
                                    Price or billing changes apply immediately to {editingPlan.active_subscribers_count ?? 0} active subscriber{(editingPlan.active_subscribers_count ?? 0) === 1 ? '' : 's'}.
                                </p>
                            )}

                            <form onSubmit={handlePlanSubmit} className="space-y-4 font-sans text-xs">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label htmlFor="plan-name" className="font-mono font-bold uppercase text-slate-700 block">
                                            Plan Name <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            id="plan-name"
                                            type="text"
                                            placeholder="e.g. Pro Plus"
                                            value={planForm.data.name}
                                            onChange={(e) => {
                                                const name = e.target.value;
                                                const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
                                                // Never overwrite a valid manual slug with an empty auto-slug.
                                                planForm.setData({
                                                    ...planForm.data,
                                                    name,
                                                    slug: slug || planForm.data.slug,
                                                });
                                            }}
                                            className="w-full px-3 py-2 border border-slate-300 font-mono focus:border-slate-900 focus:outline-hidden"
                                            required
                                        />
                                        <InputError message={planForm.errors.name} className="mt-1" />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label htmlFor="plan-slug" className="font-mono font-bold uppercase text-slate-700 block">
                                            Slug Identifier <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            id="plan-slug"
                                            type="text"
                                            placeholder="e.g. pro-plus"
                                            value={planForm.data.slug}
                                            onChange={(e) => planForm.setData('slug', e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-300 font-mono focus:border-slate-900 focus:outline-hidden"
                                            required
                                        />
                                        <InputError message={planForm.errors.slug} className="mt-1" />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="space-y-1.5">
                                        <label htmlFor="plan-price" className="font-mono font-bold uppercase text-slate-700 block">
                                            Price (USD) <span className="text-rose-500">*</span>
                                        </label>
                                        <input
                                            id="plan-price"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={planForm.data.price}
                                            onChange={(e) => planForm.setData('price', e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-300 font-mono focus:border-slate-900 focus:outline-hidden"
                                            required
                                        />
                                        <InputError message={planForm.errors.price} className="mt-1" />
                                    </div>

                                    <div className="space-y-1.5">
                                        <label htmlFor="plan-billing-period" className="font-mono font-bold uppercase text-slate-700 block">
                                            Billing Cycle
                                        </label>
                                        <select
                                            id="plan-billing-period"
                                            value={planForm.data.billing_period}
                                            onChange={(e) => planForm.setData('billing_period', e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-300 font-mono focus:border-slate-900 focus:outline-hidden"
                                        >
                                            <option value="monthly">Monthly</option>
                                            <option value="yearly">Yearly</option>
                                            <option value="lifetime">Lifetime</option>
                                        </select>
                                        <InputError message={planForm.errors.billing_period} className="mt-1" />
                                    </div>
                                </div>

                                <div className="border-t border-b border-slate-200 py-3 space-y-3">
                                    <span className="font-mono font-bold uppercase tracking-wider text-slate-800 block">
                                        Entitlement Limits (-1 = Unlimited)
                                    </span>

                                    <div className="grid grid-cols-3 gap-3">
                                        <div>
                                            <label htmlFor="plan-max-accounts" className="font-mono text-[11px] text-slate-600 block">Accounts Limit</label>
                                            <input
                                                id="plan-max-accounts"
                                                type="number"
                                                value={planForm.data.entitlements.max_accounts}
                                                onChange={(e) =>
                                                    planForm.setData('entitlements', {
                                                        ...planForm.data.entitlements,
                                                        max_accounts: parseLimitInput(e.target.value),
                                                    })
                                                }
                                                className="w-full px-2 py-1 border border-slate-300 font-mono text-xs"
                                            />
                                            <InputError
                                                message={(planForm.errors as Record<string, string | undefined>)['entitlements.max_accounts']}
                                                className="mt-1"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="plan-max-goals" className="font-mono text-[11px] text-slate-600 block">Goals Limit</label>
                                            <input
                                                id="plan-max-goals"
                                                type="number"
                                                value={planForm.data.entitlements.max_goals}
                                                onChange={(e) =>
                                                    planForm.setData('entitlements', {
                                                        ...planForm.data.entitlements,
                                                        max_goals: parseLimitInput(e.target.value),
                                                    })
                                                }
                                                className="w-full px-2 py-1 border border-slate-300 font-mono text-xs"
                                            />
                                            <InputError
                                                message={(planForm.errors as Record<string, string | undefined>)['entitlements.max_goals']}
                                                className="mt-1"
                                            />
                                        </div>
                                        <div>
                                            <label htmlFor="plan-max-budgets" className="font-mono text-[11px] text-slate-600 block">Budgets Limit</label>
                                            <input
                                                id="plan-max-budgets"
                                                type="number"
                                                value={planForm.data.entitlements.max_budgets}
                                                onChange={(e) =>
                                                    planForm.setData('entitlements', {
                                                        ...planForm.data.entitlements,
                                                        max_budgets: parseLimitInput(e.target.value),
                                                    })
                                                }
                                                className="w-full px-2 py-1 border border-slate-300 font-mono text-xs"
                                            />
                                            <InputError
                                                message={(planForm.errors as Record<string, string | undefined>)['entitlements.max_budgets']}
                                                className="mt-1"
                                            />
                                        </div>
                                    </div>
                                    <InputError
                                        message={(planForm.errors as Record<string, string | undefined>).entitlements}
                                        className="mt-1"
                                    />

                                    <div className="flex items-center gap-6 pt-2 font-mono text-xs">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={planForm.data.entitlements.ai_insights_enabled}
                                                onChange={(e) =>
                                                    planForm.setData('entitlements', {
                                                        ...planForm.data.entitlements,
                                                        ai_insights_enabled: e.target.checked,
                                                    })
                                                }
                                            />
                                            <span>Enable AI Insights</span>
                                        </label>

                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={planForm.data.entitlements.report_exports_enabled}
                                                onChange={(e) =>
                                                    planForm.setData('entitlements', {
                                                        ...planForm.data.entitlements,
                                                        report_exports_enabled: e.target.checked,
                                                    })
                                                }
                                            />
                                            <span>Enable Report Exports</span>
                                        </label>
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 font-mono">
                                    <div className="flex items-center gap-6 text-xs">
                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={planForm.data.is_active}
                                                onChange={(e) => planForm.setData('is_active', e.target.checked)}
                                            />
                                            <span>Plan Active</span>
                                        </label>

                                        <label className="flex items-center gap-2 cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={planForm.data.is_default}
                                                onChange={(e) => planForm.setData('is_default', e.target.checked)}
                                            />
                                            <span>Default Plan</span>
                                        </label>
                                    </div>
                                    {(planForm.errors.is_active || planForm.errors.is_default) && (
                                        <p className="text-rose-600 font-mono text-[11px]">
                                            {planForm.errors.is_active || planForm.errors.is_default}
                                        </p>
                                    )}

                                    <div className="flex items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => setPlanModalOpen(false)}
                                            className="px-4 py-2 border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold uppercase cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="submit"
                                            disabled={planForm.processing}
                                            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
                                        >
                                            {planForm.processing ? 'Saving...' : editingPlan ? 'Save Changes' : 'Create Plan Tier'}
                                        </button>
                                    </div>
                                </div>
                            </form>
                        </DialogPanel>
                    </div>
                </Dialog>
            </div>
        </AdminLayout>
    );
}
