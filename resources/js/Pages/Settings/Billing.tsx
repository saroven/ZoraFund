import AppLayout from '@/Layouts/AppLayout';
import { Head, router } from '@inertiajs/react';
import {
    CreditCard,
    CheckCircle2,
    XCircle,
    Zap,
    ShieldCheck,
    Clock,
    Sparkles,
    Lock,
    FileText,
    Activity,
    FolderCheck,
    Ban,
    ArrowUpRight
} from 'lucide-react';
import { useState } from 'react';
import { formatDisplayDate } from '@/lib/formatters';

interface SubscriptionPlan {
    id: string;
    name: string;
    slug: string;
    price: number | string;
    currency: string;
    billing_period: string;
    entitlements: Record<string, any>;
    is_active: boolean;
    is_default: boolean;
}

interface ActiveSubscription {
    id: string;
    status: string;
    gateway: string;
    starts_at: string | null;
    ends_at: string | null;
    trial_ends_at: string | null;
    plan: SubscriptionPlan | null;
}

interface SubscriptionHistoryItem {
    id: string;
    plan_name: string;
    plan_slug: string;
    price: number | string;
    currency: string;
    billing_period: string;
    status: string;
    gateway: string;
    starts_at: string | null;
    ends_at: string | null;
    canceled_at: string | null;
    created_at: string | null;
}

interface Props {
    activeSubscription: ActiveSubscription | null;
    plans: SubscriptionPlan[];
    history: SubscriptionHistoryItem[];
}

export default function Billing({ activeSubscription, plans = [], history = [] }: Props) {
    const [submittingPlanId, setSubmittingPlanId] = useState<string | null>(null);
    const [isCanceling, setIsCanceling] = useState(false);

    const currentPlan = activeSubscription?.plan;
    const isPaidPlan = currentPlan && currentPlan.slug !== 'free';

    const handleSubscribe = (plan: SubscriptionPlan) => {
        if (currentPlan?.id === plan.id) return;

        const isDowngrade = Number(plan.price) < Number(currentPlan?.price ?? 0);
        if (isDowngrade && !confirm(`Are you sure you want to change to ${plan.name}? Your quota limits will be updated immediately.`)) {
            return;
        }

        setSubmittingPlanId(plan.id);
        router.post(
            route('settings.billing.subscribe'),
            { plan_id: plan.id },
            {
                preserveScroll: true,
                onFinish: () => setSubmittingPlanId(null),
            }
        );
    };

    const handleCancel = () => {
        if (!confirm('Are you sure you want to cancel your paid subscription? Your account will revert to the Free Baseline plan.')) {
            return;
        }

        setIsCanceling(true);
        router.post(
            route('settings.billing.cancel'),
            {},
            {
                preserveScroll: true,
                onFinish: () => setIsCanceling(false),
            }
        );
    };

    return (
        <AppLayout header="Subscription & Billing">
            <Head title="Subscription & Billing" />

            <div className="space-y-6 font-sans">
                {/* 1. Header Title & Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">MEMBERSHIP ARCHITECTURE</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Subscription & Billing</h2>
                    </div>

                    {isPaidPlan && (
                        <div className="flex items-center gap-2 font-mono text-xs w-full sm:w-auto">
                            <button
                                type="button"
                                onClick={handleCancel}
                                disabled={isCanceling}
                                className="w-full sm:w-auto px-4 py-2 bg-rose-50 border border-rose-300 hover:bg-rose-100 text-rose-700 text-xs font-mono font-bold uppercase tracking-wider transition-colors disabled:opacity-50 cursor-pointer inline-flex items-center justify-center gap-1.5"
                            >
                                <Ban className="h-3.5 w-3.5" />
                                <span>{isCanceling ? 'Canceling...' : 'Cancel Subscription'}</span>
                            </button>
                        </div>
                    )}
                </div>

                {/* 2. Top Metric Status Overview Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-sans">
                    <div className="border-2 border-slate-900 bg-white p-5 space-y-2 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">CURRENT MEMBERSHIP</span>
                        <div className="flex items-center justify-between">
                            <h3 className="font-serif text-2xl font-bold text-slate-900">
                                {currentPlan?.name ?? 'Free Baseline'}
                            </h3>
                            <span className={`text-[10px] font-mono font-bold px-2 py-0.5 border uppercase ${
                                currentPlan?.slug === 'premium'
                                    ? 'bg-purple-100 text-purple-900 border-purple-300'
                                    : currentPlan?.slug === 'pro'
                                    ? 'bg-amber-100 text-amber-900 border-amber-300'
                                    : 'bg-slate-100 text-slate-700 border-slate-300'
                            }`}>
                                {activeSubscription?.status ?? 'ACTIVE'}
                            </span>
                        </div>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-5 space-y-2 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">BILLING RATE</span>
                        <div className="text-2xl font-mono font-bold text-slate-900 tabular-nums">
                            {currentPlan?.price ? `$${Number(currentPlan.price).toFixed(2)}` : '$0.00'}
                            <span className="text-xs text-slate-500 font-normal uppercase ml-1">/ {currentPlan?.billing_period ?? 'month'}</span>
                        </div>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-5 space-y-2 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">BILLING GATEWAY</span>
                        <div className="text-xl font-mono font-bold text-slate-900 uppercase flex items-center gap-2">
                            <CreditCard className="h-5 w-5 text-slate-700 shrink-0" />
                            <span className="truncate">{activeSubscription?.gateway ? activeSubscription.gateway.replace('_', ' ') : 'Direct'}</span>
                        </div>
                    </div>

                    <div className="border-2 border-slate-900 bg-white p-5 space-y-2 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">MEMBER SINCE</span>
                        <div className="text-xl font-mono font-bold text-slate-900 tabular-nums">
                            {activeSubscription?.starts_at ? formatDisplayDate(activeSubscription.starts_at) : 'Active Account'}
                        </div>
                    </div>
                </div>

                {/* 3. Active Entitlement Quotas & Features Panel */}
                <div className="border-2 border-slate-900 bg-white p-6 space-y-6 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)]">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div>
                            <h3 className="font-serif text-lg font-bold text-slate-900">Active Quotas & Feature Entitlements</h3>
                            <p className="text-xs text-slate-500 font-mono">Capability limits and access permissions currently applied to your account</p>
                        </div>
                        <span className="px-2.5 py-1 text-xs font-mono font-bold uppercase bg-slate-100 text-slate-700 border border-slate-300">
                            {currentPlan?.slug?.toUpperCase() ?? 'FREE'} TIER
                        </span>
                    </div>

                    {/* Numerical Quotas */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 font-mono text-xs">
                        <div className="p-4 border-2 border-slate-200 bg-slate-50/60">
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Liquid Accounts</span>
                            <span className="text-2xl font-bold text-slate-900 mt-1 block tabular-nums">
                                {currentPlan?.entitlements?.max_accounts === -1 || !currentPlan ? 'Unlimited' : currentPlan.entitlements.max_accounts}
                            </span>
                        </div>
                        <div className="p-4 border-2 border-slate-200 bg-slate-50/60">
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Savings Goals</span>
                            <span className="text-2xl font-bold text-slate-900 mt-1 block tabular-nums">
                                {currentPlan?.entitlements?.max_goals === -1 || !currentPlan ? 'Unlimited' : currentPlan.entitlements.max_goals}
                            </span>
                        </div>
                        <div className="p-4 border-2 border-slate-200 bg-slate-50/60">
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Category Budgets</span>
                            <span className="text-2xl font-bold text-slate-900 mt-1 block tabular-nums">
                                {currentPlan?.entitlements?.max_budgets === -1 || !currentPlan ? 'Unlimited' : currentPlan.entitlements.max_budgets}
                            </span>
                        </div>
                        <div className="p-4 border-2 border-slate-200 bg-slate-50/60">
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Recurring Rules</span>
                            <span className="text-2xl font-bold text-slate-900 mt-1 block tabular-nums">
                                {currentPlan?.entitlements?.max_recurring === -1 || !currentPlan ? 'Unlimited' : currentPlan.entitlements.max_recurring}
                            </span>
                        </div>
                    </div>

                    {/* Functional Features */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className={`p-4 border-2 flex items-center justify-between ${
                            currentPlan?.entitlements?.receipt_uploads_enabled
                                ? 'bg-emerald-50/60 border-emerald-300 text-emerald-950'
                                : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}>
                            <div className="flex items-center gap-2.5">
                                <FileText className="h-4 w-4 shrink-0" />
                                <span className="text-xs font-mono font-bold">Receipt Uploads</span>
                            </div>
                            {currentPlan?.entitlements?.receipt_uploads_enabled ? (
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-emerald-200 text-emerald-900 uppercase">UNLOCKED</span>
                            ) : (
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-slate-200 text-slate-600 flex items-center gap-1 uppercase">
                                    <Lock className="h-2.5 w-2.5" /> LOCKED
                                </span>
                            )}
                        </div>

                        <div className={`p-4 border-2 flex items-center justify-between ${
                            currentPlan?.entitlements?.health_diagnostics_enabled
                                ? 'bg-emerald-50/60 border-emerald-300 text-emerald-950'
                                : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}>
                            <div className="flex items-center gap-2.5">
                                <Activity className="h-4 w-4 shrink-0" />
                                <span className="text-xs font-mono font-bold">Diagnostics</span>
                            </div>
                            {currentPlan?.entitlements?.health_diagnostics_enabled ? (
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-emerald-200 text-emerald-900 uppercase">UNLOCKED</span>
                            ) : (
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-slate-200 text-slate-600 flex items-center gap-1 uppercase">
                                    <Lock className="h-2.5 w-2.5" /> LOCKED
                                </span>
                            )}
                        </div>

                        <div className={`p-4 border-2 flex items-center justify-between ${
                            currentPlan?.entitlements?.ai_insights_enabled
                                ? 'bg-emerald-50/60 border-emerald-300 text-emerald-950'
                                : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}>
                            <div className="flex items-center gap-2.5">
                                <Sparkles className="h-4 w-4 shrink-0" />
                                <span className="text-xs font-mono font-bold">AI Insights</span>
                            </div>
                            {currentPlan?.entitlements?.ai_insights_enabled ? (
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-emerald-200 text-emerald-900 uppercase">UNLOCKED</span>
                            ) : (
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-slate-200 text-slate-600 flex items-center gap-1 uppercase">
                                    <Lock className="h-2.5 w-2.5" /> LOCKED
                                </span>
                            )}
                        </div>

                        <div className={`p-4 border-2 flex items-center justify-between ${
                            currentPlan?.entitlements?.report_exports_enabled
                                ? 'bg-emerald-50/60 border-emerald-300 text-emerald-950'
                                : 'bg-slate-50 border-slate-200 text-slate-500'
                        }`}>
                            <div className="flex items-center gap-2.5">
                                <FolderCheck className="h-4 w-4 shrink-0" />
                                <span className="text-xs font-mono font-bold">Report Exports</span>
                            </div>
                            {currentPlan?.entitlements?.report_exports_enabled ? (
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-emerald-200 text-emerald-900 uppercase">UNLOCKED</span>
                            ) : (
                                <span className="text-[10px] font-mono font-bold px-2 py-0.5 bg-slate-200 text-slate-600 flex items-center gap-1 uppercase">
                                    <Lock className="h-2.5 w-2.5" /> LOCKED
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {/* 4. Plan Tiers & Entitlements Comparison Matrix */}
                <div className="bg-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] p-6 space-y-6">
                    <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                        <div>
                            <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">CHOOSE YOUR TIER</span>
                            <h3 className="font-serif text-lg font-bold text-slate-900">Plan Tiers & Entitlements</h3>
                            <p className="text-xs text-slate-500 font-mono">Available tiers and entitlement limits configured in system</p>
                        </div>
                        <span className="px-2.5 py-1 text-xs font-mono font-bold uppercase bg-slate-100 text-slate-700 border border-slate-300">
                            {plans.length} Tiers Available
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {plans.map((plan) => {
                            const isCurrent = currentPlan?.id === plan.id;
                            const isPro = plan.slug === 'pro';
                            const ent = plan.entitlements || {};
                            const priceNum = Number(plan.price ?? 0);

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
                                {
                                    label: 'Recurring Rules',
                                    value: ent.max_recurring === -1 ? 'Unlimited' : String(ent.max_recurring ?? 5),
                                },
                            ];

                            const features = [
                                { label: 'Receipt & Invoice Attachments', enabled: !!ent.receipt_uploads_enabled },
                                { label: 'Health Score Diagnostics', enabled: !!ent.health_diagnostics_enabled },
                                { label: 'AI Health Insights', enabled: !!ent.ai_insights_enabled },
                                { label: 'Report PDF/CSV Exports', enabled: !!ent.report_exports_enabled },
                            ];

                            return (
                                <div
                                    key={plan.id}
                                    className={`border-2 bg-white flex flex-col justify-between ${
                                        isCurrent
                                            ? 'border-emerald-700 ring-2 ring-emerald-700/20'
                                            : isPro
                                            ? 'border-amber-500'
                                            : 'border-slate-900'
                                    }`}
                                >
                                    <div>
                                        {/* Card Header */}
                                        <div className="px-5 pt-5 pb-4 border-b border-slate-200">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                                                    {plan.billing_period} billing
                                                </span>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    {isCurrent && (
                                                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 uppercase bg-emerald-100 text-emerald-800 border border-emerald-300">
                                                            ACTIVE PLAN
                                                        </span>
                                                    )}
                                                    {isPro && !isCurrent && (
                                                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 uppercase bg-amber-100 text-amber-900 border border-amber-300">
                                                            RECOMMENDED
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            <h4 className="font-serif text-xl font-bold text-slate-900 mt-1.5">{plan.name}</h4>
                                            <p className="font-mono text-[11px] text-slate-400 mt-0.5">
                                                /{plan.slug} · {plan.slug === 'free' ? 'Individual baseline' : plan.slug === 'pro' ? 'Advanced wealth analytics' : 'Institutional wealth power'}
                                            </p>
                                        </div>

                                        {/* Price Banner */}
                                        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/60">
                                            <div className="flex items-baseline gap-1.5">
                                                <span className="font-mono text-4xl font-bold text-slate-900 tabular-nums tracking-tight">
                                                    ${priceNum.toFixed(2)}
                                                </span>
                                                <span className="font-mono text-xs text-slate-500 uppercase">
                                                    / {plan.billing_period}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Limits & Feature Entitlements */}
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

                                    {/* Action Footer */}
                                    <div className="px-5 py-3.5 border-t border-slate-200 flex items-center justify-end font-mono">
                                        {isCurrent ? (
                                            <button
                                                type="button"
                                                disabled
                                                className="w-full py-2.5 text-xs font-bold uppercase border border-slate-300 text-slate-500 bg-slate-100 cursor-default text-center"
                                            >
                                                Active Plan
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handleSubscribe(plan)}
                                                disabled={submittingPlanId === plan.id}
                                                className={`w-full py-2.5 text-xs font-bold uppercase border transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                                                    isPro
                                                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-600 shadow-xs'
                                                        : 'border-slate-900 text-white bg-slate-900 hover:bg-slate-800'
                                                }`}
                                            >
                                                {submittingPlanId === plan.id ? (
                                                    <span>Switching...</span>
                                                ) : (
                                                    <>
                                                        <Zap className="h-3.5 w-3.5" />
                                                        <span>
                                                            {priceNum > Number(currentPlan?.price ?? 0)
                                                                ? `Upgrade to ${plan.name}`
                                                                : `Select ${plan.name}`}
                                                        </span>
                                                    </>
                                                )}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* 5. Subscription History Table */}
                <div className="border-2 border-slate-900 bg-white shadow-[2px_2px_0px_0px_rgba(15,23,42,1)] overflow-hidden">
                    <div className="p-5 sm:p-6 border-b border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-slate-700" />
                            <h3 className="font-serif text-lg font-bold text-slate-900">Subscription History</h3>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                            {history.length} Record{history.length === 1 ? '' : 's'}
                        </span>
                    </div>

                    {history.length === 0 ? (
                        <div className="p-8 text-center font-mono text-xs text-slate-500">
                            No subscription transaction history recorded.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-background border-b border-slate-200">
                                    <tr>
                                        <th className="px-4 sm:px-6 py-3 text-[10px] sm:text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                                            Plan Tier
                                        </th>
                                        <th className="px-4 sm:px-6 py-3 text-[10px] sm:text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                                            Rate & Frequency
                                        </th>
                                        <th className="px-4 sm:px-6 py-3 text-[10px] sm:text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                                            Gateway
                                        </th>
                                        <th className="px-4 sm:px-6 py-3 text-[10px] sm:text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                                            Effective Date
                                        </th>
                                        <th className="px-4 sm:px-6 py-3 text-[10px] sm:text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                                            Canceled / Expired
                                        </th>
                                        <th className="px-4 sm:px-6 py-3 text-[10px] sm:text-[11px] font-mono font-bold text-slate-500 uppercase tracking-widest text-right">
                                            Status
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 font-sans">
                                    {history.map((item) => (
                                        <tr key={item.id} className="hover:bg-background transition-colors">
                                            <td className="px-4 sm:px-6 py-3.5 text-xs font-mono font-bold text-slate-900">
                                                {item.plan_name}
                                            </td>
                                            <td className="px-4 sm:px-6 py-3.5 text-xs font-mono text-slate-700 tabular-nums">
                                                ${Number(item.price).toFixed(2)} / {item.billing_period}
                                            </td>
                                            <td className="px-4 sm:px-6 py-3.5 text-xs font-mono uppercase text-slate-500">
                                                {item.gateway ? item.gateway.replace('_', ' ') : 'Direct'}
                                            </td>
                                            <td className="px-4 sm:px-6 py-3.5 text-xs font-mono text-slate-600 tabular-nums">
                                                {item.starts_at ? formatDisplayDate(item.starts_at) : '—'}
                                            </td>
                                            <td className="px-4 sm:px-6 py-3.5 text-xs font-mono text-slate-500 tabular-nums">
                                                {item.canceled_at
                                                    ? formatDisplayDate(item.canceled_at)
                                                    : item.ends_at
                                                    ? formatDisplayDate(item.ends_at)
                                                    : '—'}
                                            </td>
                                            <td className="px-4 sm:px-6 py-3.5 text-xs font-mono text-right">
                                                <span className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                                    item.status === 'active'
                                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                                        : item.status === 'canceled'
                                                        ? 'bg-slate-100 text-slate-600 border border-slate-300'
                                                        : 'bg-amber-100 text-amber-900 border border-amber-300'
                                                }`}>
                                                    {item.status}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
