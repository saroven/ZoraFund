import { useState, useEffect } from 'react';
import { X, Lock, Activity, TrendingUp, Wallet, AlertTriangle, Target, Lightbulb, LucideIcon } from 'lucide-react';

interface DiagnosticItem {
    key: string;
    label: string;
    value: string;
    score: number;
    recommendation: string;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    enabled: boolean;
}

/* Slug-keyed icon map — matches the `key` field from the backend,
   eliminating fragile Unicode character matching. */
const ICON_MAP: Record<string, LucideIcon> = {
    savings_rate: TrendingUp,
    emergency_fund: Wallet,
    debt_to_income: AlertTriangle,
    goal_progress: Target,
};

const bandColor = (score: number) =>
    score >= 60
        ? { bar: 'bg-emerald-600', text: 'text-emerald-800', bg: 'bg-emerald-50', border: 'border-emerald-200' }
        : score >= 30
        ? { bar: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' }
        : { bar: 'bg-rose-600', text: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200' };

/**
 * Read the XSRF-TOKEN cookie so we can send it as a header.
 * Laravel's session driver sets this cookie automatically.
 */
function getCsrfToken(): string {
    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

export default function HealthDiagnosticsPanel({ isOpen, onClose, enabled }: Props) {
    const [diagnostics, setDiagnostics] = useState<DiagnosticItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!isOpen || !enabled) return;

        setLoading(true);
        setError(null);

        fetch('/api/health-score/diagnostics', {
            headers: {
                Accept: 'application/json',
                'X-XSRF-TOKEN': getCsrfToken(),
            },
            credentials: 'same-origin',
        })
            .then((res) => {
                if (!res.ok) throw new Error('Failed to load diagnostics');
                return res.json();
            })
            .then((data) => setDiagnostics(data.diagnostics || []))
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, [isOpen, enabled]);

    if (!isOpen) return null;

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 z-40 bg-slate-900/40 transition-opacity"
                onClick={onClose}
            />

            {/* Slide-over panel */}
            <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md border-l-2 border-slate-900 bg-white shadow-xl flex flex-col transition-transform">
                {/* Header */}
                <div className="flex items-center justify-between border-b-2 border-slate-900 px-6 py-4">
                    <div className="flex items-center gap-2">
                        <Activity className="h-5 w-5 text-slate-700" />
                        <h2 className="font-serif text-lg font-bold text-slate-900 tracking-tight">Diagnostics</h2>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-1.5 border border-slate-300 hover:bg-slate-100 transition-colors"
                    >
                        <X className="h-4 w-4 text-slate-600" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                    {!enabled ? (
                        /* Locked banner for free-tier users */
                        <div className="border-2 border-slate-900 bg-slate-50 p-6 text-center space-y-3">
                            <Lock className="h-8 w-8 text-slate-400 mx-auto" />
                            <p className="font-serif text-lg font-bold text-slate-900">Premium Feature</p>
                            <p className="text-xs font-mono text-slate-500 leading-relaxed">
                                Detailed health diagnostics and actionable recommendations are available on the Pro plan and above.
                            </p>
                            <a
                                href="/settings/billing"
                                className="inline-block mt-2 px-4 py-2 border-2 border-slate-900 bg-slate-900 text-white text-xs font-mono font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors"
                            >
                                Upgrade Plan
                            </a>
                        </div>
                    ) : loading ? (
                        <div className="space-y-4">
                            {[1, 2, 3, 4].map((i) => (
                                <div key={i} className="border border-slate-200 p-4 animate-pulse space-y-3">
                                    <div className="h-4 bg-slate-200 w-1/3" />
                                    <div className="h-2 bg-slate-100 w-full" />
                                    <div className="h-3 bg-slate-100 w-2/3" />
                                </div>
                            ))}
                        </div>
                    ) : error ? (
                        <div className="border-2 border-rose-300 bg-rose-50 p-4 text-xs font-mono text-rose-700">
                            {error}
                        </div>
                    ) : (
                        diagnostics.map((item) => {
                            const band = bandColor(item.score);
                            const Icon = ICON_MAP[item.key] || Activity;
                            return (
                                <div key={item.key} className="border-2 border-slate-900 bg-white p-5 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-2">
                                            <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center shrink-0">
                                                <Icon className={`h-4 w-4 ${band.text}`} />
                                            </div>
                                            <span className="text-sm font-semibold text-slate-900">{item.label}</span>
                                        </div>
                                        <span className={`text-xl font-mono font-bold tabular-nums ${band.text}`}>
                                            {item.score}<span className="text-xs font-normal text-slate-400">/100</span>
                                        </span>
                                    </div>

                                    {/* Score bar */}
                                    <div className="w-full bg-slate-100 h-2 border border-slate-200">
                                        <div
                                            className={`h-full transition-all duration-500 ${band.bar}`}
                                            style={{ width: `${Math.min(100, item.score)}%` }}
                                        />
                                    </div>

                                    {/* Value */}
                                    <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                                        Current: {item.value}
                                    </p>

                                    {/* Recommendation */}
                                    <div className={`border ${band.border} ${band.bg} p-3`}>
                                        <div className="flex items-start gap-2">
                                            <Lightbulb className={`h-4 w-4 shrink-0 mt-0.5 ${band.text}`} />
                                            <p className="text-xs font-sans text-slate-700 leading-relaxed">
                                                {item.recommendation}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>
            </div>
        </>
    );
}
