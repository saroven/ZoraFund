import { useState, useEffect } from 'react';
import { X, Lock, Activity, TrendingUp, Wallet, AlertTriangle, Target, Lightbulb, LucideIcon } from 'lucide-react';

interface DiagnosticItem {
    key: string;
    label: string;
    value: string;
    score: number;
    recommendation: string;
}

interface HistoryItem {
    date: string;
    score: number;
    grade: string;
}

interface DeltaItem {
    points: number;
    direction: 'up' | 'down' | 'same';
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    enabled: boolean;
    hasData?: boolean;
}

/* Slug-keyed icon map — matches the `key` field from the backend. */
const ICON_MAP: Record<string, LucideIcon> = {
    savings_rate: TrendingUp,
    emergency_fund: Wallet,
    debt_to_income: AlertTriangle,
    goal_progress: Target,
};

const bandColor = (score: number, isUnrated = false) => {
    if (isUnrated) {
        return {
            bar: 'bg-slate-300',
            text: 'text-slate-600',
            bg: 'bg-slate-50',
            border: 'border-slate-200',
        };
    }
    return score >= 60
        ? { bar: 'bg-emerald-600', text: 'text-emerald-800', bg: 'bg-emerald-50', border: 'border-emerald-200' }
        : score >= 30
        ? { bar: 'bg-amber-500', text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' }
        : { bar: 'bg-rose-600', text: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200' };
};

function getCsrfToken(): string {
    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

function TrendAreaChart({ history }: { history: HistoryItem[] }) {
    if (!history || history.length < 2) return null;

    const width = 360;
    const height = 90;
    const padding = 12;

    const scores = history.map((h) => h.score);
    const minScore = Math.max(0, Math.min(...scores) - 10);
    const maxScore = Math.min(100, Math.max(...scores) + 10);
    const range = maxScore - minScore || 1;

    const points = history.map((h, i) => {
        const x = padding + (i / (history.length - 1)) * (width - 2 * padding);
        const y = height - padding - ((h.score - minScore) / range) * (height - 2 * padding);
        return { x, y, score: h.score, date: h.date };
    });

    const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    const areaD = `${pathD} L ${points[points.length - 1].x.toFixed(1)} ${height - padding} L ${points[0].x.toFixed(1)} ${height - padding} Z`;
    const lastPoint = points[points.length - 1];

    return (
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
            <defs>
                <linearGradient id="scoreTrendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0f172a" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#0f172a" stopOpacity="0.0" />
                </linearGradient>
            </defs>

            {/* Grid line */}
            <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="#e2e8f0" strokeDasharray="3 3" />
            <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#cbd5e1" />

            {/* Area & Line */}
            <path d={areaD} fill="url(#scoreTrendGradient)" />
            <path d={pathD} fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

            {/* Current value point */}
            <circle cx={lastPoint.x} cy={lastPoint.y} r="4" fill="#0f172a" stroke="#ffffff" strokeWidth="2" />
        </svg>
    );
}

export default function HealthDiagnosticsPanel({ isOpen, onClose, enabled, hasData }: Props) {
    const [diagnostics, setDiagnostics] = useState<DiagnosticItem[]>([]);
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [delta, setDelta] = useState<DeltaItem | null>(null);
    const [isDataAvailable, setIsDataAvailable] = useState<boolean>(hasData ?? true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (typeof hasData === 'boolean') {
            setIsDataAvailable(hasData);
        }
    }, [hasData]);

    useEffect(() => {
        if (!isOpen || !enabled) return;

        setLoading(true);
        setError(null);

        const headers = {
            Accept: 'application/json',
            'X-XSRF-TOKEN': getCsrfToken(),
        };

        Promise.all([
            fetch('/api/health-score/diagnostics', { headers, credentials: 'same-origin' }).then((res) => {
                if (!res.ok) throw new Error('Failed to load diagnostics');
                return res.json();
            }),
            fetch('/api/health-score/history?days=30', { headers, credentials: 'same-origin' }).then((res) => {
                if (!res.ok) return { history: [], delta: null };
                return res.json();
            }),
        ])
            .then(([diagData, histData]) => {
                setDiagnostics(diagData.diagnostics || []);
                if (typeof diagData.has_data === 'boolean') {
                    setIsDataAvailable(diagData.has_data);
                }
                setHistory(histData.history || []);
                setDelta(histData.delta || null);
            })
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
                        className="p-1.5 border border-slate-300 hover:bg-slate-100 transition-colors cursor-pointer"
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
                        <>
                            {/* Awaiting Activity Notice when user has no data */}
                            {!isDataAvailable && (
                                <div className="border-2 border-slate-900 bg-slate-50 p-5 space-y-3">
                                    <div className="flex items-center gap-2">
                                        <Activity className="h-5 w-5 text-slate-700" />
                                        <p className="font-serif text-base font-bold text-slate-900">Awaiting Financial Activity</p>
                                    </div>
                                    <p className="text-xs font-sans text-slate-600 leading-relaxed">
                                        Detailed diagnostics, velocity trends, and personalized recommendations activate once your first account or transaction is recorded.
                                    </p>
                                    <div className="flex items-center gap-2 pt-1">
                                        <a
                                            href="/accounts"
                                            className="px-3 py-1.5 border border-slate-900 bg-slate-900 text-white text-xs font-mono font-bold uppercase tracking-wider hover:bg-slate-800 transition-colors"
                                        >
                                            Add Account
                                        </a>
                                        <a
                                            href="/transactions"
                                            className="px-3 py-1.5 border border-slate-300 bg-white text-slate-800 text-xs font-mono font-bold uppercase tracking-wider hover:bg-slate-100 transition-colors"
                                        >
                                            Add Transaction
                                        </a>
                                    </div>
                                </div>
                            )}

                            {/* 30-Day Trend Chart */}
                            {isDataAvailable && history.length >= 2 && (
                                <div className="border-2 border-slate-900 bg-slate-50 p-4 space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
                                                30-Day Velocity
                                            </span>
                                            <p className="text-sm font-serif font-bold text-slate-900">Score Trajectory</p>
                                        </div>
                                        {delta && (
                                            <span
                                                className={`text-[10px] font-mono font-bold border px-2 py-0.5 uppercase tracking-wider ${
                                                    delta.direction === 'up'
                                                        ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                                                        : delta.direction === 'down'
                                                        ? 'border-rose-300 bg-rose-100 text-rose-800'
                                                        : 'border-slate-300 bg-white text-slate-700'
                                                }`}
                                            >
                                                {delta.direction === 'up'
                                                    ? `▲ +${delta.points} pts`
                                                    : delta.direction === 'down'
                                                    ? `▼ -${delta.points} pts`
                                                    : '● Stable'}
                                            </span>
                                        )}
                                    </div>
                                    <div className="h-24 w-full pt-1">
                                        <TrendAreaChart history={history} />
                                    </div>
                                </div>
                            )}

                            {/* Factor Diagnostic Items */}
                            {diagnostics.map((item) => {
                                const band = bandColor(item.score, !isDataAvailable);
                                const Icon = ICON_MAP[item.key] || Activity;
                                return (
                                    <div key={item.key} className={`border-2 border-slate-900 p-5 space-y-3 ${!isDataAvailable ? 'bg-slate-50/50' : 'bg-white'}`}>
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center shrink-0">
                                                    <Icon className={`h-4 w-4 ${band.text}`} />
                                                </div>
                                                <span className="text-sm font-semibold text-slate-900">{item.label}</span>
                                            </div>
                                            <span className={`text-xl font-mono font-bold tabular-nums ${band.text}`}>
                                                {!isDataAvailable ? '--' : item.score}<span className="text-xs font-normal text-slate-400">/100</span>
                                            </span>
                                        </div>

                                        {/* Score bar */}
                                        <div className="w-full bg-slate-100 h-2 border border-slate-200">
                                            <div
                                                className={`h-full transition-all duration-500 ${band.bar}`}
                                                style={{ width: `${!isDataAvailable ? 0 : Math.min(100, item.score)}%` }}
                                            />
                                        </div>

                                        {/* Value */}
                                        <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider">
                                            Current: {!isDataAvailable ? 'No records' : item.value}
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
                            })}
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
