import { router } from '@inertiajs/react';
import {
    BellOff,
    BellRing,
    Check,
    CheckCircle2,
    Handshake,
    Landmark,
    Loader2,
    Mail,
    MailOpen,
    Receipt,
    Smartphone,
    Target,
    TrendingUp,
    Zap,
} from 'lucide-react';
import { ComponentType, useEffect, useRef, useState } from 'react';

export interface ReminderRule {
    id: string;
    type: string;
    enabled: boolean;
    days_before: number[];
    channels: string[];
    digest: string;
}

const DAY_OPTIONS = [
    { value: 0, title: 'Due date', hint: 'Same day' },
    { value: 1, title: '1 day', hint: 'before' },
    { value: 3, title: '3 days', hint: 'before' },
    { value: 7, title: '7 days', hint: 'before' },
] as const;

interface TypeMeta {
    label: string;
    blurb: string;
    icon: ComponentType<{ className?: string }>;
    tile: string;
}

const TYPE_META: Record<string, TypeMeta> = {
    bill_due: {
        label: 'Bill due',
        blurb: 'Recurring bills, rent, utilities and subscriptions.',
        icon: Receipt,
        tile: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    debt_emi: {
        label: 'Debt EMI',
        blurb: 'Loan instalments and credit-card payoffs coming due.',
        icon: Landmark,
        tile: 'bg-rose-50 text-rose-700 border-rose-200',
    },
    lending_due: {
        label: 'Loans given due',
        blurb: 'Reminders when someone is due to pay you back.',
        icon: Handshake,
        tile: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    goal_deadline: {
        label: 'Goal deadline',
        blurb: 'Savings goals approaching their target date.',
        icon: Target,
        tile: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    investment_maturity: {
        label: 'Investment maturity',
        blurb: 'FDs, bonds and deposits about to mature.',
        icon: TrendingUp,
        tile: 'bg-amber-50 text-amber-800 border-amber-200',
    },
};

function metaFor(type: string): TypeMeta {
    return (
        TYPE_META[type] ?? {
            label: type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
            blurb: 'Automated reminders for this category.',
            icon: BellRing,
            tile: 'bg-slate-100 text-slate-700 border-slate-200',
        }
    );
}

type RulePatchPayload = { enabled?: boolean; days_before?: number[]; channels?: string[]; digest?: string };

function Toggle({
    checked,
    onChange,
    label,
    disabled = false,
}: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 ${
                checked ? 'bg-slate-900 border-slate-900' : 'bg-slate-200 border-slate-300 hover:border-slate-400'
            }`}
        >
            <span
                className={`inline-flex h-[18px] w-[18px] items-center justify-center rounded-full bg-white shadow-sm transition-transform duration-200 ${
                    checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
                }`}
            >
                {checked && <Check className="h-3 w-3 text-slate-900" strokeWidth={3.5} />}
            </span>
        </button>
    );
}

function summaryFor(rule: ReminderRule): string {
    if (!rule.enabled) return 'Paused — you will not be reminded about this category.';
    const n = (rule.days_before ?? []).length;
    if (n === 0) return 'No timing selected — pick at least one window below.';
    const mailOn = (rule.channels ?? []).includes('mail');
    const when = [...(rule.days_before ?? [])].sort((a, b) => b - a).map((d) => (d === 0 ? 'due date' : `${d}d before`)).join(' · ');
    if (!mailOn) return `${n} in-app nudge${n > 1 ? 's' : ''} (${when}). Email is off.`;
    return `${n} nudge${n > 1 ? 's' : ''} (${when}) · ${rule.digest === 'instant' ? 'email instantly' : 'email as daily digest'}.`;
}

function RuleCard({ rule, onPatch }: { rule: ReminderRule; onPatch: (id: string, payload: RulePatchPayload) => void }) {
    const meta = metaFor(rule.type);
    const Icon = meta.icon;
    const days = rule.days_before ?? [];
    const channels = rule.channels ?? [];
    const mailOn = channels.includes('mail');
    const enabled = rule.enabled;

    const toggleDay = (d: number) => {
        const on = days.includes(d);
        const next = on ? days.filter((x) => x !== d) : [...days, d].sort((a, b) => a - b);
        onPatch(rule.id, { days_before: next });
    };

    const toggleMail = (next: boolean) => {
        onPatch(rule.id, { channels: next ? ['database', 'mail'] : ['database'] });
    };

    return (
        <article
            className={`flex flex-col h-full justify-between overflow-hidden rounded-xl border bg-white transition-all duration-200 ${
                enabled
                    ? 'border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.06)] hover:border-slate-300 hover:shadow-[0_4px_16px_rgba(15,23,42,0.08)]'
                    : 'border-slate-200 bg-slate-50/70'
            }`}
        >
            {/* Header */}
            <div className="flex items-start gap-3.5 p-4 sm:p-5 pb-3.5">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${meta.tile} ${enabled ? '' : 'grayscale opacity-60'}`}>
                    <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-serif text-[17px] font-bold text-slate-900 leading-tight">{meta.label}</h4>
                        <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-mono font-bold uppercase tracking-wider ${
                                enabled ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'
                            }`}
                        >
                            <span className={`h-1.5 w-1.5 rounded-full ${enabled ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                            {enabled ? 'Active' : 'Paused'}
                        </span>
                    </div>
                    <p className="mt-0.5 text-xs font-sans text-slate-500 leading-snug">{meta.blurb}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5 pt-0.5">
                    <Toggle checked={enabled} onChange={(next) => onPatch(rule.id, { enabled: next })} label={`${meta.label} reminders enabled`} />
                </div>
            </div>

            {/* Body */}
            <div className="flex-1 flex flex-col justify-between px-4 sm:px-5 pb-4 sm:pb-5 space-y-4">
                {!enabled && (
                    <div className="rounded-lg border border-slate-200 bg-slate-100/70 px-3 py-2 text-[11px] font-sans text-slate-600 flex items-center gap-2">
                        <BellOff className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>Category is paused. Toggle switch above to re-enable automated alerts.</span>
                    </div>
                )}

                <div className={enabled ? '' : 'opacity-40 pointer-events-none select-none'} aria-disabled={!enabled}>
                    {/* Timing */}
                    <div>
                        <div className="flex items-baseline justify-between gap-2 mb-2">
                            <p className="text-[11px] font-mono font-bold uppercase tracking-widest text-slate-500">
                                Remind me
                            </p>
                            <p className="text-[11px] font-sans text-slate-400">
                                {days.length === 0 ? 'Nothing selected' : `${days.length} of 4 selected`}
                            </p>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="group" aria-label={`${meta.label} reminder timing`}>
                            {DAY_OPTIONS.map((opt) => {
                                const on = days.includes(opt.value);
                                return (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        aria-pressed={on}
                                        onClick={() => toggleDay(opt.value)}
                                        className={`flex flex-col items-center justify-center rounded-lg border px-1 py-2 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 active:scale-[0.97] ${
                                            on
                                                ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                                                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:bg-slate-50'
                                        }`}
                                    >
                                        <span className="text-[13px] font-bold font-sans leading-none">{opt.title}</span>
                                        <span className={`mt-1 text-[10px] font-mono leading-none ${on ? 'text-slate-300' : 'text-slate-400'}`}>{opt.hint}</span>
                                    </button>
                                );
                            })}
                        </div>
                        {days.length === 0 && (
                            <p className="mt-2 text-xs font-sans text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                                Pick at least one window or you’ll miss this reminder entirely.
                            </p>
                        )}
                    </div>

                    <div className="h-px bg-slate-100 my-4" />

                    {/* Delivery — stacked rows */}
                    <div className="space-y-2">
                        <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2">
                            <span className="flex h-8 w-8 items-center justify-center rounded-md bg-slate-900 text-white shrink-0">
                                <Smartphone className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="text-[13px] font-sans font-semibold text-slate-800 leading-none">In-app inbox</p>
                                <p className="mt-1 text-[11px] font-sans text-slate-400 leading-none">Always on · instant</p>
                            </div>
                            <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-mono font-bold text-emerald-700 uppercase shrink-0">
                                <Check className="h-3 w-3" strokeWidth={3} />
                            </span>
                        </div>

                        <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2">
                            <span className={`flex h-8 w-8 items-center justify-center rounded-md border shrink-0 transition-colors ${mailOn ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-400'}`}>
                                <Mail className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="text-[13px] font-sans font-semibold text-slate-800 leading-none">Email</p>
                                <p className="mt-1 text-[11px] font-sans text-slate-400 leading-none">{mailOn ? 'Copy by email' : 'Email off'}</p>
                            </div>
                            <span className="shrink-0">
                                <Toggle checked={mailOn} onChange={toggleMail} label={`${meta.label} email notifications`} />
                            </span>
                        </div>
                    </div>

                    {/* Digest cadence */}
                    <div className={`mt-2 flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-colors ${mailOn ? 'border-slate-200 bg-slate-50/60' : 'border-slate-100 bg-slate-50/40 opacity-60'}`}>
                        <p className="flex items-center gap-1.5 text-[11px] font-mono font-bold uppercase tracking-widest text-slate-500 shrink-0">
                            <MailOpen className="h-3.5 w-3.5" />
                            Email rhythm
                        </p>
                        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 gap-1 sm:ml-auto" role="group" aria-label={`${meta.label} email cadence`}>
                            {(
                                [
                                    { value: 'instant', label: 'Instant', icon: Zap },
                                    { value: 'daily', label: 'Daily digest', icon: MailOpen },
                                ] as const
                            ).map((opt) => {
                                const active = rule.digest === opt.value;
                                const OptIcon = opt.icon;
                                return (
                                    <button
                                        key={opt.value}
                                        type="button"
                                        aria-pressed={active}
                                        disabled={!mailOn}
                                        onClick={() => onPatch(rule.id, { digest: opt.value })}
                                        className={`inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-sans font-semibold transition-all cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-slate-900 ${
                                            active ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                                        }`}
                                    >
                                        <OptIcon className="h-3.5 w-3.5" />
                                        {opt.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Live preview */}
                    <p className="mt-3 flex items-start gap-1.5 text-xs font-sans text-slate-500 leading-relaxed">
                        <BellRing className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>{summaryFor(rule)}</span>
                    </p>
                </div>
            </div>
        </article>
    );
}

export default function ReminderPreferencesForm({ rules = [] }: { rules?: ReminderRule[] }) {
    const activeCount = rules.filter((r) => r.enabled).length;
    const emailCount = rules.filter((r) => (r.channels ?? []).includes('mail')).length;
    const [saving, setSaving] = useState(false);
    const [savedState, setSavedState] = useState(false);
    const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        return () => {
            if (savedTimerRef.current) {
                clearTimeout(savedTimerRef.current);
            }
        };
    }, []);

    const triggerPatch = (url: string, payload: Record<string, unknown>) => {
        if (savedTimerRef.current) {
            clearTimeout(savedTimerRef.current);
            savedTimerRef.current = null;
        }
        router.patch(url, payload as never, {
            preserveScroll: true,
            onStart: () => {
                setSaving(true);
                setSavedState(false);
            },
            onSuccess: () => {
                setSavedState(true);
                savedTimerRef.current = setTimeout(() => {
                    setSavedState(false);
                    savedTimerRef.current = null;
                }, 2000);
            },
            onFinish: () => {
                setSaving(false);
            },
        });
    };

    const handlePatchRule = (id: string, payload: RulePatchPayload) => {
        triggerPatch(route('reminders.rules.update', id), payload);
    };

    const setAll = (enabled: boolean) => {
        triggerPatch(route('reminders.rules.bulk-update'), { enabled });
    };

    return (
        <section className="w-full">
            <header className="mb-5 pb-4 border-b border-slate-200">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                        <span className="text-xs font-mono font-bold uppercase tracking-widest text-slate-500 block">
                            Alert preferences
                        </span>
                        <h3 className="font-serif text-2xl font-bold text-slate-900 tracking-tight">Reminder Preferences</h3>
                    </div>

                    {/* Live Auto-save indicator */}
                    <div className="text-xs font-mono font-semibold flex items-center gap-1.5 h-6">
                        {saving && (
                            <span className="text-slate-500 flex items-center gap-1 animate-pulse">
                                <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-700" />
                                <span>Saving...</span>
                            </span>
                        )}
                        {!saving && savedState && (
                            <span className="text-emerald-800 flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Auto-saved</span>
                            </span>
                        )}
                    </div>
                </div>

                <p className="mt-1 text-xs font-sans text-slate-600 leading-relaxed">
                    Choose how far ahead we nudge you, and whether a copy lands in your inbox. New categories appear here automatically.
                </p>

                {rules.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-mono font-bold text-slate-700">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            {activeCount} of {rules.length} active
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-mono font-bold text-slate-700">
                            <Mail className="h-3 w-3" />
                            {emailCount} with email
                        </span>
                        <span className="mx-1 hidden h-4 w-px bg-slate-200 sm:block" />
                        <button
                            type="button"
                            onClick={() => setAll(true)}
                            className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-700 underline decoration-slate-300 underline-offset-4 hover:text-slate-900 hover:decoration-slate-900 transition-colors cursor-pointer"
                        >
                            Enable all
                        </button>
                        <button
                            type="button"
                            onClick={() => setAll(false)}
                            className="text-[11px] font-mono font-bold uppercase tracking-wider text-slate-500 underline decoration-slate-200 underline-offset-4 hover:text-slate-900 hover:decoration-slate-900 transition-colors cursor-pointer"
                        >
                            Pause all
                        </button>
                    </div>
                )}
            </header>

            {rules.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-6 text-center">
                    <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400">
                        <BellOff className="h-5 w-5" />
                    </span>
                    <h4 className="mt-3 font-serif text-lg font-bold text-slate-900">No custom rules yet</h4>
                    <p className="mx-auto mt-1 max-w-sm text-xs font-sans text-slate-500 leading-relaxed">
                        Sensible defaults apply — in-app + daily email digest at 3 days, 1 day and on the due date. Your personalised controls will appear here shortly.
                    </p>
                </div>
            ) : (
                <div>
                    <div className="grid gap-4 md:grid-cols-2">
                        {[...rules]
                            .sort((a, b) => Number(b.enabled) - Number(a.enabled) || a.type.localeCompare(b.type))
                            .map((rule) => (
                                <RuleCard key={rule.id} rule={rule} onPatch={handlePatchRule} />
                            ))}
                    </div>
                    <p className="pt-3 text-[11px] font-sans text-slate-400 leading-relaxed">
                        In-app reminders are always on so nothing slips through. Email is optional per category — turn it off to keep a category quiet.
                    </p>
                </div>
            )}
        </section>
    );
}
