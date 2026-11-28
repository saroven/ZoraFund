import AppLayout from '@/Layouts/AppLayout';
import { Head, router } from '@inertiajs/react';
import {
    CreditCard,
    Check,
    X,
    Zap,
    ShieldCheck,
    Clock,
    Sparkles,
    Lock,
    FileText,
    Activity,
    FolderCheck,
    Ban
} from 'lucide-react';
import { useState } from 'react';
import { formatDisplayDate } from '@/lib/formatters';
import ConfirmDialog from '@/Components/ConfirmDialog';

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

function formatPlanPrice(amount: number | string, currencyCode?: string): string {
    const value = Number(amount) || 0;
    const code = (currencyCode || 'USD').toUpperCase();
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: code,
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        }).format(value);
    } catch {
        return `${code} ${value.toFixed(2)}`;
    }
}

export default function Billing({ activeSubscription, plans = [], history = [] }: Props) {
    const [submittingPlanId, setSubmittingPlanId] = useState<string | null>(null);
    const [isCanceling, setIsCanceling] = useState(false);
    const [confirmAction, setConfirmAction] = useState<{
        title: string;
        message: string;
        confirmLabel: string;
        tone: 'danger' | 'primary';
        onConfirm: () => void;
    } | null>(null);

    const currentPlan = activeSubscription?.plan;
    const isPaidPlan = currentPlan && currentPlan.slug !== 'free';

    const executeSubscribe = (plan: SubscriptionPlan) => {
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

    const handleSubscribe = (plan: SubscriptionPlan) => {
        if (currentPlan?.id === plan.id) return;

        const isDowngrade = Number(plan.price) < Number(currentPlan?.price ?? 0);
        if (isDowngrade) {
            setConfirmAction({
                title: `Switch to ${plan.name}?`,
                message: `Are you sure you want to change to ${plan.name}? Your quota limits will be updated immediately.`,
                confirmLabel: `Switch to ${plan.name}`,
                tone: 'primary',
                onConfirm: () => executeSubscribe(plan),
            });
            return;
        }

        executeSubscribe(plan);
    };

    const handleCancel = () => {
        setConfirmAction({
            title: 'Cancel Subscription',
            message: 'Are you sure you want to cancel your paid subscription? Your account will revert to the Free Baseline plan.',
            confirmLabel: 'Cancel Subscription',
            tone: 'danger',
            onConfirm: () => {
                setIsCanceling(true);
                router.post(
                    route('settings.billing.cancel'),
                    {},
                    {
                        preserveScroll: true,
                        onFinish: () => setIsCanceling(false),
                    }
                );
            },
        });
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

                {/* 2. Active Plan Overview Card */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:p-8 space-y-6 shadow-xs">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                        <div className="space-y-1.5">
                            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">CURRENT ACTIVE PLAN</span>
                            <div className="flex items-center gap-3">
                                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900">
                                    {currentPlan?.name ?? 'Free Baseline'}
                                </h3>
                                <span className={`inline-flex items-center px-2 py-0.5 text-xs font-mono font-bold uppercase tracking-wider ${
                                    currentPlan?.slug === 'premium'
                                        ? 'bg-purple-100 text-purple-900 border border-purple-300'
                                        : currentPlan?.slug === 'pro'
                                        ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                        : 'bg-slate-100 text-slate-700 border border-slate-300'
                                }`}>
                                    {activeSubscription?.status ?? 'ACTIVE'}
                                </span>
                            </div>
                            <p className="text-xs font-mono text-slate-500">
                                {currentPlan?.price
                                    ? `${formatPlanPrice(currentPlan.price, currentPlan.currency)} / ${currentPlan.billing_period}`
                                    : 'Free Forever'}
                                {activeSubscription?.starts_at && (
                                    <> &bull; Member since {formatDisplayDate(activeSubscription.starts_at)}</>
                                )}
                            </p>
                        </div>

                        <div className="flex items-center gap-2 font-mono">
                            <div className="px-4 py-3 bg-slate-50 border border-slate-200 text-left">
                                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Gateway</span>
                                <span className="text-xs font-bold text-slate-900 uppercase">
                                    {activeSubscription?.gateway ? activeSubscription.gateway.replace('_', ' ') : 'Direct'}
                                </span>
                            </div>
                            <div className="px-4 py-3 bg-slate-50 border border-slate-200 text-left">
                                <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Status</span>
                                <span className="text-xs font-bold text-emerald-700 uppercase flex items-center gap-1">
                                    <ShieldCheck className="h-3 w-3" />
                                    {(activeSubscription?.status ?? 'active').replace(/_/g, ' ')}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Entitlement Quotas & Features */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <h4 className="font-serif text-base font-bold text-slate-900 flex items-center gap-2">
                                <Sparkles className="h-4 w-4 text-amber-600" />
                                <span>Your Plan Features & Quotas</span>
                            </h4>
                            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                                {currentPlan?.slug?.toUpperCase() ?? 'FREE'} TIER ALLOCATIONS
                            </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
                            <div className="p-3 border border-slate-200 bg-slate-50/60">
                                <span className="text-[10px] text-slate-500 uppercase block">Accounts Limit</span>
                                <span className="text-sm font-bold text-slate-900 mt-0.5 block tabular-nums">
                                    {currentPlan?.entitlements?.max_accounts === -1 || !currentPlan ? 'Unlimited' : currentPlan.entitlements.max_accounts}
                                </span>
                            </div>
                            <div className="p-3 border border-slate-200 bg-slate-50/60">
                                <span className="text-[10px] text-slate-500 uppercase block">Goals Limit</span>
                                <span className="text-sm font-bold text-slate-900 mt-0.5 block tabular-nums">
                                    {currentPlan?.entitlements?.max_goals === -1 || !currentPlan ? 'Unlimited' : currentPlan.entitlements.max_goals}
                                </span>
                            </div>
                            <div className="p-3 border border-slate-200 bg-slate-50/60">
                                <span className="text-[10px] text-slate-500 uppercase block">Budgets Limit</span>
                                <span className="text-sm font-bold text-slate-900 mt-0.5 block tabular-nums">
                                    {currentPlan?.entitlements?.max_budgets === -1 || !currentPlan ? 'Unlimited' : currentPlan.entitlements.max_budgets}
                                </span>
                            </div>
                            <div className="p-3 border border-slate-200 bg-slate-50/60">
                                <span className="text-[10px] text-slate-500 uppercase block">Recurring Rules</span>
                                <span className="text-sm font-bold text-slate-900 mt-0.5 block tabular-nums">
                                    {currentPlan?.entitlements?.max_recurring === -1 || !currentPlan ? 'Unlimited' : currentPlan.entitlements.max_recurring}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-3">
                            <div className={`p-3 border flex items-center justify-between ${
                                currentPlan?.entitlements?.receipt_uploads_enabled
                                    ? 'bg-emerald-50/60 border-emerald-300 text-emerald-900'
                                    : 'bg-slate-50 border-slate-200 text-slate-500'
                            }`}>
                                <div className="flex items-center gap-2">
                                    <FileText className="h-4 w-4" />
                                    <span className="text-xs font-mono font-bold">Receipt Uploads</span>
                                </div>
                                {currentPlan?.entitlements?.receipt_uploads_enabled ? (
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-emerald-200 text-emerald-900">PRO UNLOCKED</span>
                                ) : (
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-200 text-slate-600 flex items-center gap-1">
                                        <Lock className="h-2.5 w-2.5" /> LOCKED
                                    </span>
                                )}
                            </div>

                            <div className={`p-3 border flex items-center justify-between ${
                                currentPlan?.entitlements?.health_diagnostics_enabled
                                    ? 'bg-emerald-50/60 border-emerald-300 text-emerald-900'
                                    : 'bg-slate-50 border-slate-200 text-slate-500'
                            }`}>
                                <div className="flex items-center gap-2">
                                    <Activity className="h-4 w-4" />
                                    <span className="text-xs font-mono font-bold">Health Diagnostics</span>
                                </div>
                                {currentPlan?.entitlements?.health_diagnostics_enabled ? (
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-emerald-200 text-emerald-900">PRO UNLOCKED</span>
                                ) : (
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-200 text-slate-600 flex items-center gap-1">
                                        <Lock className="h-2.5 w-2.5" /> LOCKED
                                    </span>
                                )}
                            </div>

                            <div className={`p-3 border flex items-center justify-between ${
                                currentPlan?.entitlements?.ai_insights_enabled
                                    ? 'bg-emerald-50/60 border-emerald-300 text-emerald-900'
                                    : 'bg-slate-50 border-slate-200 text-slate-500'
                            }`}>
                                <div className="flex items-center gap-2">
                                    <Sparkles className="h-4 w-4" />
                                    <span className="text-xs font-mono font-bold">AI Insights</span>
                                </div>
                                {currentPlan?.entitlements?.ai_insights_enabled ? (
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-emerald-200 text-emerald-900">PRO UNLOCKED</span>
                                ) : (
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-200 text-slate-600 flex items-center gap-1">
                                        <Lock className="h-2.5 w-2.5" /> LOCKED
                                    </span>
                                )}
                            </div>

                            <div className={`p-3 border flex items-center justify-between ${
                                currentPlan?.entitlements?.report_exports_enabled
                                    ? 'bg-emerald-50/60 border-emerald-300 text-emerald-900'
                                    : 'bg-slate-50 border-slate-200 text-slate-500'
                            }`}>
                                <div className="flex items-center gap-2">
                                    <FolderCheck className="h-4 w-4" />
                                    <span className="text-xs font-mono font-bold">Report Exports</span>
                                </div>
                                {currentPlan?.entitlements?.report_exports_enabled ? (
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-emerald-200 text-emerald-900">PRO UNLOCKED</span>
                                ) : (
                                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 bg-slate-200 text-slate-600 flex items-center gap-1">
                                        <Lock className="h-2.5 w-2.5" /> LOCKED
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* 3. Plan Comparison / Upgrade Grid (Beloved Design) */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                        <div>
                            <span className="text-[10px] sm:text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">CHOOSE YOUR TIER</span>
                            <h3 className="font-serif text-2xl font-bold text-slate-900">Available Subscription Plans</h3>
                            <p className="mt-1 text-xs font-mono text-slate-600">
                                Upgrade anytime to unlock high-capacity ledgers, unlimited goals, and automated analytics.
                            </p>
                        </div>
                        <span className="px-2.5 py-1 text-xs font-mono font-bold uppercase bg-slate-100 text-slate-700 border border-slate-300 shrink-0">
                            {plans.length} Tiers Available
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {plans.map((plan) => {
                            const isCurrent = currentPlan?.id === plan.id;
                            const isPro = plan.slug === 'pro';
                            const priceNum = Number(plan.price);

                            return (
                                <div
                                    key={plan.id}
                                    className={`relative flex flex-col justify-between border-2 p-6 transition-all ${
                                        isCurrent
                                            ? 'border-slate-900 bg-white shadow-md ring-2 ring-slate-900/10'
                                            : isPro
                                            ? 'border-amber-500 bg-white shadow-sm'
                                            : 'border-slate-300 bg-white'
                                    }`}
                                >
                                    {(isPro || isCurrent) && (
                                        <div className="absolute -top-3 inset-x-4 flex items-center justify-between gap-2 pointer-events-none">
                                            <div>
                                                {isPro && (
                                                    <span className="inline-block bg-amber-500 text-slate-900 text-[10px] font-mono font-bold px-2.5 py-0.5 uppercase tracking-wider border border-amber-600">
                                                        Most Popular
                                                    </span>
                                                )}
                                            </div>
                                            <div>
                                                {isCurrent && (
                                                    <span className="inline-block bg-slate-900 text-white text-[10px] font-mono font-bold px-2.5 py-0.5 uppercase tracking-wider">
                                                        Current Plan
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    <div>
                                        {/* Plan Header */}
                                        <div className="border-b border-slate-200 pb-4">
                                            <h4 className="font-serif text-2xl font-bold text-slate-900">{plan.name}</h4>
                                            <div className="mt-2 flex items-baseline gap-1">
                                                <span className="font-mono text-3xl font-bold text-slate-900">
                                                    {formatPlanPrice(priceNum, plan.currency)}
                                                </span>
                                                <span className="font-mono text-xs text-slate-500">
                                                    /{plan.billing_period}
                                                </span>
                                            </div>
                                            <p className="mt-2 text-xs font-mono text-slate-500 leading-relaxed">
                                                {plan.slug === 'free'
                                                    ? 'Essential wealth tracking for individuals getting started.'
                                                    : plan.slug === 'pro'
                                                    ? 'Power tools, receipt attachment, and advanced diagnostics.'
                                                    : 'Enterprise-grade wealth tracking, priority AI, and unlimited capacity.'}
                                            </p>
                                        </div>

                                        {/* Features List */}
                                        <ul className="mt-5 space-y-3 font-mono text-xs text-slate-700">
                                            <li className="flex items-center gap-2.5">
                                                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                                                <span>
                                                    {plan.entitlements?.max_accounts === -1 ? 'Unlimited Accounts' : `${plan.entitlements?.max_accounts ?? 3} Accounts`}
                                                </span>
                                            </li>
                                            <li className="flex items-center gap-2.5">
                                                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                                                <span>
                                                    {plan.entitlements?.max_goals === -1 ? 'Unlimited Savings Goals' : `${plan.entitlements?.max_goals ?? 3} Savings Goals`}
                                                </span>
                                            </li>
                                            <li className="flex items-center gap-2.5">
                                                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                                                <span>
                                                    {plan.entitlements?.max_budgets === -1 ? 'Unlimited Category Budgets' : `${plan.entitlements?.max_budgets ?? 2} Category Budgets`}
                                                </span>
                                            </li>
                                            <li className="flex items-center gap-2.5">
                                                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                                                <span>
                                                    {plan.entitlements?.max_recurring === -1 ? 'Unlimited Recurring Schedules' : `${plan.entitlements?.max_recurring ?? 5} Recurring Schedules`}
                                                </span>
                                            </li>
                                            <li className="flex items-center gap-2.5">
                                                {plan.entitlements?.receipt_uploads_enabled ? (
                                                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                                                ) : (
                                                    <X className="h-4 w-4 text-slate-300 shrink-0" />
                                                )}
                                                <span className={plan.entitlements?.receipt_uploads_enabled ? 'font-bold text-slate-900' : 'text-slate-400'}>
                                                    Receipt & Invoice Attachments
                                                </span>
                                            </li>
                                            <li className="flex items-center gap-2.5">
                                                {plan.entitlements?.health_diagnostics_enabled ? (
                                                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                                                ) : (
                                                    <X className="h-4 w-4 text-slate-300 shrink-0" />
                                                )}
                                                <span className={plan.entitlements?.health_diagnostics_enabled ? 'font-bold text-slate-900' : 'text-slate-400'}>
                                                    Health Score Diagnostics
                                                </span>
                                            </li>
                                            <li className="flex items-center gap-2.5">
                                                {plan.entitlements?.ai_insights_enabled ? (
                                                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                                                ) : (
                                                    <X className="h-4 w-4 text-slate-300 shrink-0" />
                                                )}
                                                <span className={plan.entitlements?.ai_insights_enabled ? 'font-bold text-slate-900' : 'text-slate-400'}>
                                                    AI Predictive Insights
                                                </span>
                                            </li>
                                            <li className="flex items-center gap-2.5">
                                                {plan.entitlements?.report_exports_enabled ? (
                                                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                                                ) : (
                                                    <X className="h-4 w-4 text-slate-300 shrink-0" />
                                                )}
                                                <span className={plan.entitlements?.report_exports_enabled ? 'font-bold text-slate-900' : 'text-slate-400'}>
                                                    Audit-Ready Statement Exports
                                                </span>
                                            </li>
                                        </ul>
                                    </div>

                                    {/* Action Button */}
                                    <div className="mt-8 pt-4 border-t border-slate-100">
                                        {isCurrent ? (
                                            <button
                                                type="button"
                                                disabled
                                                className="w-full py-2.5 bg-slate-100 border border-slate-300 text-slate-500 font-mono text-xs font-bold uppercase tracking-wider cursor-default text-center"
                                            >
                                                Active Plan
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => handleSubscribe(plan)}
                                                disabled={submittingPlanId !== null}
                                                className={`w-full py-2.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                                                    isPro
                                                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border border-amber-600 shadow-xs'
                                                        : 'bg-slate-900 hover:bg-slate-800 text-white'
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

                {/* 4. Billing History Section */}
                <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:p-8 space-y-4 shadow-xs">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                        <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-slate-600" />
                            <h3 className="font-serif text-lg font-bold text-slate-900">Subscription History</h3>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">
                            {history.length} Record{history.length === 1 ? '' : 's'}
                        </span>
                    </div>

                    {history.length === 0 ? (
                        <div className="py-8 text-center font-mono text-xs text-slate-500 border border-dashed border-slate-200">
                            No subscription history recorded yet.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left font-mono text-xs border-collapse">
                                <thead>
                                    <tr className="border-b-2 border-slate-900 text-[10px] uppercase text-slate-500 bg-slate-50/60">
                                        <th className="py-2.5 px-3">Plan</th>
                                        <th className="py-2.5 px-3">Rate</th>
                                        <th className="py-2.5 px-3">Gateway</th>
                                        <th className="py-2.5 px-3">Started</th>
                                        <th className="py-2.5 px-3">Ended / Canceled</th>
                                        <th className="py-2.5 px-3 text-right">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {history.map((item) => (
                                        <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="py-3 px-3 font-bold text-slate-900">
                                                {item.plan_name}
                                            </td>
                                            <td className="py-3 px-3 text-slate-600 tabular-nums">
                                                {formatPlanPrice(item.price, item.currency)} / {item.billing_period}
                                            </td>
                                            <td className="py-3 px-3 uppercase text-slate-500 text-[11px]">
                                                {item.gateway ? item.gateway.replace('_', ' ') : 'Direct'}
                                            </td>
                                            <td className="py-3 px-3 text-slate-600 tabular-nums">
                                                {item.starts_at ? formatDisplayDate(item.starts_at) : '—'}
                                            </td>
                                            <td className="py-3 px-3 text-slate-500 tabular-nums">
                                                {item.canceled_at
                                                    ? formatDisplayDate(item.canceled_at)
                                                    : item.ends_at
                                                    ? formatDisplayDate(item.ends_at)
                                                    : '—'}
                                            </td>
                                            <td className="py-3 px-3 text-right">
                                                <span className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                                                    item.status === 'active'
                                                        ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                                        : item.status === 'canceled'
                                                        ? 'bg-slate-100 text-slate-600 border border-slate-200'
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
            <ConfirmDialog
                isOpen={!!confirmAction}
                onClose={() => setConfirmAction(null)}
                onConfirm={() => confirmAction?.onConfirm()}
                title={confirmAction?.title ?? ''}
                message={confirmAction?.message ?? ''}
                confirmLabel={confirmAction?.confirmLabel}
                tone={confirmAction?.tone}
            />
        </AppLayout>
    );
}
