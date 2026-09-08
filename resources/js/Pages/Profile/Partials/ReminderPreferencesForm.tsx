import { router } from '@inertiajs/react';
import { BellRing, CheckCircle2 } from 'lucide-react';

export interface ReminderRule {
    id: string;
    type: string;
    enabled: boolean;
    days_before: number[];
    channels: string[];
    digest: string;
}

const DAY_OPTIONS = [0, 1, 3, 7];

export default function ReminderPreferencesForm({ rules = [] }: { rules?: ReminderRule[] }) {
    return (
        <div className="space-y-6 max-w-2xl">
            <div className="pb-4 border-b border-slate-200">
                <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-widest block">ALERT PREFERENCES</span>
                <h3 className="font-serif text-xl font-bold text-slate-900">Reminder Preferences</h3>
                <p className="text-[11px] font-mono text-slate-500 mt-1">
                    Per-type windows, email and digest. New types (Debt, Investments) appear here automatically.
                </p>
            </div>

            {rules.length === 0 ? (
                <p className="text-xs font-mono text-slate-500 flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" /> Defaults apply: 3/1/0 days, inbox + email digest.
                </p>
            ) : (
                <div className="space-y-4">
                    {rules.map((rule) => (
                        <div key={rule.id} className="p-4 border border-slate-200 bg-background space-y-3">
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-xs font-mono font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                                    <BellRing className="h-3.5 w-3.5" />
                                    {rule.type.replace(/_/g, ' ')}
                                </span>
                                <label className="flex items-center gap-2 text-xs font-mono text-slate-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={rule.enabled}
                                        onChange={(e) =>
                                            router.patch(route('reminders.rules.update', rule.id), { enabled: e.target.checked }, { preserveScroll: true })
                                        }
                                        className="h-4 w-4 border-slate-300 text-slate-900 focus:ring-slate-900"
                                    />
                                    Enabled
                                </label>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
                                <span className="text-slate-500">Days:</span>
                                {DAY_OPTIONS.map((d) => {
                                    const on = (rule.days_before ?? []).includes(d);
                                    return (
                                        <button
                                            key={d}
                                            type="button"
                                            onClick={() => {
                                                const next = on
                                                    ? rule.days_before.filter((x) => x !== d)
                                                    : [...(rule.days_before ?? []), d];
                                                router.patch(route('reminders.rules.update', rule.id), { days_before: next }, { preserveScroll: true });
                                            }}
                                            aria-pressed={on}
                                            className={`px-2.5 py-1 font-bold border transition-colors cursor-pointer ${
                                                on ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-300 bg-white text-slate-600 hover:border-slate-500'
                                            }`}
                                        >
                                            {d === 0 ? 'D-day' : `-${d}d`}
                                        </button>
                                    );
                                })}
                            </div>

                            <div className="flex items-center gap-3 font-mono text-xs">
                                <label className="flex items-center gap-1.5 text-slate-700 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={(rule.channels ?? []).includes('mail')}
                                        onChange={(e) => {
                                            const next = e.target.checked
                                                ? [...new Set([...(rule.channels ?? []), 'mail'])]
                                                : (rule.channels ?? []).filter((c) => c !== 'mail');
                                            router.patch(route('reminders.rules.update', rule.id), { channels: next }, { preserveScroll: true });
                                        }}
                                        className="h-4 w-4 border-slate-300 text-slate-900 focus:ring-slate-900"
                                    />
                                    Email
                                </label>
                                <select
                                    value={rule.digest}
                                    onChange={(e) =>
                                        router.patch(route('reminders.rules.update', rule.id), { digest: e.target.value }, { preserveScroll: true })
                                    }
                                    className="form-select-sm"
                                    aria-label="Digest cadence"
                                >
                                    <option value="daily">Daily digest</option>
                                    <option value="instant">Instant mail</option>
                                </select>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
