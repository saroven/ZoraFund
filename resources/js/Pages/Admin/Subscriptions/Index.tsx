import { useState } from 'react';
import { Head, useForm, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import {
    CreditCard,
    TrendingUp,
    Users as UsersIcon,
    DollarSign,
    RefreshCw,
    Shield,
    Plus,
    CheckCircle2,
    XCircle,
    Search,
    Award,
    Sparkles,
    FileText,
} from 'lucide-react';
import { Dialog, DialogPanel, DialogTitle, DialogBackdrop } from '@headlessui/react';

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

    const handleFilterSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            route('admin.subscriptions.index'),
            { search, plan: selectedPlanFilter },
            { preserveState: true, replace: true }
        );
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
                    {/* MRR */}
                    <div className="bg-white p-6 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-bold uppercase text-slate-500 tracking-wider">
                                Monthly Recurring (MRR)
                            </span>
                            <div className="p-2 bg-emerald-50 border border-emerald-300 text-emerald-700">
                                <DollarSign className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="text-3xl font-mono font-bold text-slate-900">
                            ${metrics.mrr.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </div>
                        <p className="text-[11px] font-mono text-slate-500">Active monthly subscriptions total</p>
                    </div>

                    {/* ARR */}
                    <div className="bg-white p-6 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-bold uppercase text-slate-500 tracking-wider">
                                Annualized Revenue (ARR)
                            </span>
                            <div className="p-2 bg-blue-50 border border-blue-300 text-blue-700">
                                <TrendingUp className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="text-3xl font-mono font-bold text-slate-900">
                            ${metrics.arr.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </div>
                        <p className="text-[11px] font-mono text-slate-500">Run-rate projection (MRR × 12)</p>
                    </div>

                    {/* ARPU */}
                    <div className="bg-white p-6 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-bold uppercase text-slate-500 tracking-wider">
                                Avg Rev / User (ARPU)
                            </span>
                            <div className="p-2 bg-indigo-50 border border-indigo-300 text-indigo-700">
                                <UsersIcon className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="text-3xl font-mono font-bold text-slate-900">
                            ${metrics.arpu.toFixed(2)}
                        </div>
                        <p className="text-[11px] font-mono text-slate-500">
                            Across {metrics.active_subscribers_count} active user(s)
                        </p>
                    </div>

                    {/* Churn Rate */}
                    <div className="bg-white p-6 border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-bold uppercase text-slate-500 tracking-wider">
                                Trailing 30D Churn
                            </span>
                            <div className="p-2 bg-rose-50 border border-rose-300 text-rose-700">
                                <RefreshCw className="h-4 w-4" />
                            </div>
                        </div>
                        <div className="text-3xl font-mono font-bold text-slate-900">
                            {metrics.churn_rate}%
                        </div>
                        <p className="text-[11px] font-mono text-slate-500">
                            {metrics.canceled_last_30_days} canceled in past 30 days
                        </p>
                    </div>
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
                            return (
                                <div
                                    key={plan.id}
                                    className={`border-2 p-5 space-y-4 flex flex-col justify-between ${
                                        plan.is_default
                                            ? 'border-emerald-600 bg-emerald-50/20'
                                            : 'border-slate-900 bg-white'
                                    }`}
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="font-serif text-lg font-bold text-slate-900">
                                                {plan.name}
                                            </span>
                                            <div className="flex items-center gap-1.5">
                                                {plan.is_default && (
                                                    <span className="px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-600 text-white">
                                                        DEFAULT
                                                    </span>
                                                )}
                                                <span
                                                    className={`px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider border ${
                                                        plan.is_active
                                                            ? 'bg-slate-100 text-slate-800 border-slate-300'
                                                            : 'bg-rose-100 text-rose-800 border-rose-300'
                                                    }`}
                                                >
                                                    {plan.is_active ? 'ACTIVE' : 'INACTIVE'}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-baseline gap-1 font-mono">
                                            <span className="text-2xl font-bold text-slate-900">${Number(plan.price).toFixed(2)}</span>
                                            <span className="text-xs text-slate-500 uppercase">/ {plan.billing_period}</span>
                                        </div>

                                        <div className="pt-3 border-t border-slate-200 space-y-2 text-xs font-sans">
                                            <div className="flex items-center justify-between font-mono">
                                                <span className="text-slate-600">Max Liquid Accounts:</span>
                                                <span className="font-bold text-slate-900">
                                                    {ent.max_accounts === -1 ? 'Unlimited (∞)' : ent.max_accounts ?? '3'}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between font-mono">
                                                <span className="text-slate-600">Max Savings Goals:</span>
                                                <span className="font-bold text-slate-900">
                                                    {ent.max_goals === -1 ? 'Unlimited (∞)' : ent.max_goals ?? '3'}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between font-mono">
                                                <span className="text-slate-600">Max Category Budgets:</span>
                                                <span className="font-bold text-slate-900">
                                                    {ent.max_budgets === -1 ? 'Unlimited (∞)' : ent.max_budgets ?? '2'}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between font-mono">
                                                <span className="text-slate-600">AI Health Insights:</span>
                                                <span className={`font-bold ${ent.ai_insights_enabled ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                    {ent.ai_insights_enabled ? 'Included' : 'Disabled'}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between font-mono">
                                                <span className="text-slate-600">Report PDF/CSV Exports:</span>
                                                <span className={`font-bold ${ent.report_exports_enabled ? 'text-emerald-700' : 'text-slate-400'}`}>
                                                    {ent.report_exports_enabled ? 'Included' : 'Disabled'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* 4. Subscriber Directory Table */}
                <div className="bg-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] p-6 space-y-6">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                        <div>
                            <h3 className="font-serif text-lg font-bold text-slate-900">Subscriber Directory & Active Subscriptions</h3>
                            <p className="text-xs text-slate-500 font-mono">Manage active user plans and perform override grants</p>
                        </div>

                        {/* Search & Filter Form */}
                        <form onSubmit={handleFilterSubmit} className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                            <div className="relative flex-1 sm:w-64">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search name or email..."
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full pl-9 pr-3 py-1.5 border border-slate-300 text-xs font-mono focus:border-slate-900 focus:outline-hidden"
                                />
                            </div>

                            <select
                                value={selectedPlanFilter}
                                onChange={(e) => setSelectedPlanFilter(e.target.value)}
                                className="px-3 py-1.5 border border-slate-300 text-xs font-mono focus:border-slate-900 focus:outline-hidden"
                            >
                                <option value="">All Tiers</option>
                                {plans.map((p) => (
                                    <option key={p.slug} value={p.slug}>
                                        {p.name}
                                    </option>
                                ))}
                            </select>

                            <button
                                type="submit"
                                className="px-3 py-1.5 bg-slate-900 text-white font-mono text-xs font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                                Filter
                            </button>
                        </form>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto border border-slate-200">
                        <table className="w-full text-left text-xs font-sans">
                            <thead className="bg-slate-900 text-white font-mono text-[11px] uppercase tracking-wider">
                                <tr>
                                    <th className="p-3">User Details</th>
                                    <th className="p-3">Active Plan Tier</th>
                                    <th className="p-3">Status & Gateway</th>
                                    <th className="p-3">Grant Reason / Active Since</th>
                                    <th className="p-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200">
                                {subscribers.data.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="p-6 text-center text-slate-500 font-mono">
                                            No subscribers found matching your criteria.
                                        </td>
                                    </tr>
                                ) : (
                                    subscribers.data.map((user) => {
                                        const sub = user.active_subscription;
                                        const plan = sub?.plan;

                                        return (
                                            <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                                                <td className="p-3">
                                                    <div className="font-bold text-slate-900">{user.name}</div>
                                                    <div className="font-mono text-[11px] text-slate-500">{user.email}</div>
                                                </td>
                                                <td className="p-3">
                                                    {plan ? (
                                                        <span className="inline-flex items-center gap-1 px-2 py-1 bg-slate-100 border border-slate-300 font-mono font-bold text-slate-800">
                                                            <Award className="h-3 w-3 text-emerald-600" />
                                                            {plan.name} (${Number(plan.price).toFixed(2)})
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center px-2 py-1 bg-amber-50 border border-amber-300 font-mono text-amber-800">
                                                            No Plan Assigned
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="p-3 font-mono">
                                                    <div className="flex items-center gap-1.5">
                                                        <span
                                                            className={`px-2 py-0.5 text-[10px] font-bold uppercase border ${
                                                                sub?.status === 'active'
                                                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                                                    : 'bg-rose-50 text-rose-800 border-rose-300'
                                                            }`}
                                                        >
                                                            {sub?.status || 'inactive'}
                                                        </span>
                                                        <span className="text-[10px] text-slate-400 uppercase">
                                                            ({sub?.gateway || 'none'})
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="p-3">
                                                    <div className="text-slate-700 text-xs italic">
                                                        {sub?.grant_reason || 'Standard assignment'}
                                                    </div>
                                                    {sub?.starts_at && (
                                                        <div className="font-mono text-[10px] text-slate-400">
                                                            Since {new Date(sub.starts_at).toLocaleDateString()}
                                                        </div>
                                                    )}
                                                </td>
                                                <td className="p-3 text-right">
                                                    <button
                                                        onClick={() => openGrantModal(user)}
                                                        className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white font-mono text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                                                    >
                                                        Grant Plan Override
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {subscribers.last_page > 1 && (
                        <div className="flex items-center justify-between pt-4 border-t border-slate-200 font-mono text-xs">
                            <span className="text-slate-500">
                                Showing page {subscribers.current_page} of {subscribers.last_page} ({subscribers.total} total users)
                            </span>
                            <div className="flex items-center gap-1">
                                {subscribers.links.map((link, idx) => (
                                    <button
                                        key={idx}
                                        disabled={!link.url}
                                        onClick={() => link.url && router.get(link.url, {}, { preserveState: true })}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                        className={`px-2.5 py-1 border text-xs font-mono transition-colors cursor-pointer ${
                                            link.active
                                                ? 'bg-slate-900 text-white border-slate-900 font-bold'
                                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                        } ${!link.url ? 'opacity-40 cursor-not-allowed' : ''}`}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>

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
                                        onChange={(e) => grantForm.setData('plan_id', e.target.value)}
                                        className="w-full px-3 py-2 border border-slate-300 font-mono text-xs focus:border-slate-900 focus:outline-hidden"
                                    >
                                        {plans.map((plan) => (
                                            <option key={plan.id} value={plan.id}>
                                                {plan.name} — ${Number(plan.price).toFixed(2)} ({plan.billing_period})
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
                                                createPlanForm.setData({ ...createPlanForm.data, name, slug });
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
