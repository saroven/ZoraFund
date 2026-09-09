import { Link } from '@inertiajs/react';
import { TrendingUp, Wallet, Target, AlertTriangle, ArrowRight, LucideIcon } from 'lucide-react';
import { WidgetShell } from '@/Components/Dashboard/WidgetParts';

interface SubScore {
    value: number;
    score: number;
    label: string;
}

interface HealthData {
    composite: number;
    grade: 'excellent' | 'good' | 'fair' | 'critical';
    delta?: {
        points: number;
        direction: 'up' | 'down' | 'same';
    };
    history?: Array<{
        date: string;
        score: number;
        grade: string;
    }>;
    subs: {
        savings_rate: SubScore;
        emergency_fund: SubScore;
        debt_to_income: SubScore;
        goal_progress: SubScore;
    };
}

interface Props {
    healthScore: HealthData;
    onViewDiagnostics?: () => void;
}

type FactorKey = keyof HealthData['subs'];
type Band = 'strong' | 'watch' | 'risk';

const FACTOR_ORDER: FactorKey[] = ['savings_rate', 'emergency_fund', 'debt_to_income', 'goal_progress'];

const bandOf = (score: number): Band => (score >= 60 ? 'strong' : score >= 30 ? 'watch' : 'risk');

const BAND_STYLE: Record<Band, { bar: string; tone: string }> = {
    strong: { bar: 'bg-emerald-600', tone: 'text-emerald-800' },
    watch: { bar: 'bg-amber-500', tone: 'text-amber-700' },
    risk: { bar: 'bg-rose-600', tone: 'text-rose-700' },
};

const GRADE_CONFIG: Record<string, { ring: string; badge: string; label: string; headline: string }> = {
    excellent: { ring: '#065f46', badge: 'border-emerald-700 bg-emerald-700 text-white', label: 'Excellent', headline: 'Resilient across the board — keep the rhythm.' },
    good: { ring: '#059669', badge: 'border-emerald-600 bg-emerald-50 text-emerald-900', label: 'Good', headline: 'Solid foundation — one area needs tightening.' },
    fair: { ring: '#d97706', badge: 'border-amber-400 bg-amber-50 text-amber-900', label: 'Fair', headline: 'Fragile in places — start with the focus fix below.' },
    critical: { ring: '#dc2626', badge: 'border-rose-400 bg-rose-50 text-rose-900', label: 'Critical', headline: 'Needs attention now — tackle the focus fix first.' },
};

const FALLBACK_GRADE = { ring: '#64748b', badge: 'border-slate-400 bg-slate-100 text-slate-700', label: 'Unrated', headline: 'Score data is incomplete — check back after more activity.' };

const FALLBACK_SUB: SubScore = { value: 0, score: 0, label: 'No data yet' };

const FACTOR_META: Record<FactorKey, { label: string; icon: LucideIcon; tip: string; cta: string; href: string }> = {
    savings_rate: {
        label: 'Savings Rate',
        icon: TrendingUp,
        tip: 'Spend less than you earn — trim your top expense category first.',
        cta: 'Review spending',
        href: route('transactions.index'),
    },
    emergency_fund: {
        label: 'Emergency Fund',
        icon: Wallet,
        tip: 'Build a cash buffer that covers 6 months of expenses.',
        cta: 'Build buffer',
        href: route('accounts.index'),
    },
    debt_to_income: {
        label: 'Debt-to-Income',
        icon: AlertTriangle,
        tip: 'Attack minimum payments to free up monthly cashflow.',
        cta: 'Pay down debt',
        href: route('debts.index'),
    },
    goal_progress: {
        label: 'Goal Progress',
        icon: Target,
        tip: 'Small, steady deposits keep every goal on track.',
        cta: 'Fund goals',
        href: route('goals.index'),
    },
};

/* Severity-tinted callout tones, matching PriorityInsightsWidget. */
const FOCUS_TONE: Record<Band, string> = {
    strong: 'border-emerald-600 bg-emerald-50 text-emerald-900',
    watch: 'border-amber-400 bg-amber-50 text-amber-900',
    risk: 'border-rose-400 bg-rose-50 text-rose-900',
};

function ScoreRing({ score, grade, size = 120 }: { score: number; grade: string; size?: number }) {
    const cfg = GRADE_CONFIG[grade] ?? FALLBACK_GRADE;
    const clamped = Math.min(100, Math.max(0, score));
    const stroke = size >= 100 ? 7 : 6;
    const radius = size / 2 - stroke - 1;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (clamped / 100) * circumference;
    const center = size / 2;

    return (
        <div
            role="img"
            aria-label={`Financial health score ${score} out of 100, graded ${cfg.label}`}
            className="relative flex items-center justify-center shrink-0"
        >
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
                <circle cx={center} cy={center} r={radius} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
                <circle
                    cx={center} cy={center} r={radius}
                    fill="none"
                    stroke={cfg.ring}
                    strokeWidth={stroke}
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className="transition-all duration-700"
                />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`${size >= 100 ? 'text-3xl' : 'text-2xl'} font-mono font-bold text-slate-900 tabular-nums`}>{score}</span>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500">/ 100</span>
            </div>
        </div>
    );
}

function DeltaBadge({ delta }: { delta?: HealthData['delta'] }) {
    if (!delta || delta.points === 0) {
        return (
            <span className="text-[10px] font-mono text-slate-500 border border-slate-200 px-2 py-0.5 uppercase tracking-wider bg-slate-50">
                Stable
            </span>
        );
    }

    if (delta.direction === 'up') {
        return (
            <span className="text-[10px] font-mono font-bold text-emerald-800 border border-emerald-300 bg-emerald-50 px-2 py-0.5 uppercase tracking-wider">
                ▲ +{delta.points} pts
            </span>
        );
    }

    return (
        <span className="text-[10px] font-mono font-bold text-rose-800 border border-rose-300 bg-rose-50 px-2 py-0.5 uppercase tracking-wider">
            ▼ -{delta.points} pts
        </span>
    );
}

function Sparkline({ history, width = 110, height = 28 }: { history?: HealthData['history']; width?: number; height?: number }) {
    if (!history || history.length < 2) return null;

    const scores = history.map((h) => h.score);
    const min = Math.min(...scores, 0);
    const max = Math.max(...scores, 100);
    const range = max - min || 1;

    const points = history
        .map((h, i) => {
            const x = (i / (history.length - 1)) * width;
            const y = height - ((h.score - min) / range) * (height - 6) - 3;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');

    return (
        <div className="hidden md:flex flex-col items-end">
            <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest mb-1">30d Velocity</span>
            <svg width={width} height={height} className="overflow-visible">
                <polyline
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={points}
                />
            </svg>
        </div>
    );
}

export default function HealthScoreWidget({ healthScore, onViewDiagnostics }: Props) {
    const { composite = 0, grade = 'unknown', delta, history } = healthScore;
    // Tolerate partial payloads: missing factors render as zeroed tiles, not crashes.
    const subs: HealthData['subs'] = {
        savings_rate: healthScore.subs?.savings_rate ?? FALLBACK_SUB,
        emergency_fund: healthScore.subs?.emergency_fund ?? FALLBACK_SUB,
        debt_to_income: healthScore.subs?.debt_to_income ?? FALLBACK_SUB,
        goal_progress: healthScore.subs?.goal_progress ?? FALLBACK_SUB,
    };
    const cfg = GRADE_CONFIG[grade] ?? FALLBACK_GRADE;

    const focusKey = FACTOR_ORDER.reduce((a, b) => (subs[a].score <= subs[b].score ? a : b));
    const focus = subs[focusKey];
    const focusMeta = FACTOR_META[focusKey];
    const focusBand = bandOf(focus.score);

    const strongKey = FACTOR_ORDER.reduce((a, b) => (subs[a].score >= subs[b].score ? a : b));
    const strong = subs[strongKey];
    const strongMeta = FACTOR_META[strongKey];

    return (
        <WidgetShell
            eyebrow="Financial Resilience"
            title="Health Score"
            actionNode={
                onViewDiagnostics && (
                    <button
                        type="button"
                        onClick={onViewDiagnostics}
                        className="text-xs font-mono font-bold text-slate-700 hover:text-slate-900 inline-flex items-center gap-1 shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-slate-900 rounded-xs cursor-pointer"
                    >
                        <span>View Diagnostics</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                )
            }
        >
            {/* Header strip: ring + grade verdict + strongest factor */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 pb-5 border-b border-slate-200">
                <ScoreRing score={composite} grade={grade} size={84} />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-[10px] font-mono font-bold border px-2 py-0.5 uppercase tracking-wider ${cfg.badge}`}>
                            {cfg.label}
                        </span>
                        <DeltaBadge delta={delta} />
                        <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                            4 factors · protection 60 / growth 40
                        </span>
                    </div>
                    <p className="mt-1.5 text-xs font-sans text-slate-600 leading-relaxed max-w-xl">
                        {cfg.headline}
                    </p>
                </div>
                <div className="sm:text-right shrink-0 border-t sm:border-t-0 border-slate-100 pt-3 sm:pt-0 flex flex-col items-start sm:items-end justify-between">
                    <div>
                        <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-400">
                            Strongest
                        </p>
                        <p className="text-xs font-mono font-bold text-emerald-800 mt-0.5">
                            {strongMeta.label} · {strong.score}/100
                        </p>
                    </div>
                    <Sparkline history={history} />
                </div>
            </div>

            {/* Factor tiles: compact stat blocks so bars stay dense */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 mt-5">
                {FACTOR_ORDER.map((key) => {
                    const sub = subs[key];
                    const meta = FACTOR_META[key];
                    const band = BAND_STYLE[bandOf(sub.score)];
                    const Icon = meta.icon;
                    return (
                        <div key={key} className="border border-slate-200 bg-background p-4 space-y-3">
                            <div className="flex items-center justify-between gap-2">
                                <div className="h-8 w-8 border border-slate-300 bg-white flex items-center justify-center shrink-0">
                                    <Icon className={`h-4 w-4 ${band.tone}`} />
                                </div>
                                <p className={`text-2xl font-mono font-bold tabular-nums ${band.tone}`}>
                                    {sub.score}
                                    <span className="text-xs font-normal text-slate-400">/100</span>
                                </p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-slate-900">{meta.label}</p>
                                <p className="text-[10px] font-mono text-slate-500 mt-0.5">{sub.label}</p>
                            </div>
                            <div
                                className="w-full bg-slate-100 h-2 border border-slate-200"
                                role="progressbar"
                                aria-valuenow={Math.min(100, Math.round(sub.score))}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label={`${meta.label} score`}
                            >
                                <div
                                    className={`h-full transition-all duration-500 ${band.bar}`}
                                    style={{ width: `${Math.min(100, sub.score)}%` }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Actionable next step: weakest factor with coaching + deep link. */}
            <div className={`mt-5 border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${FOCUS_TONE[focusBand]}`}>
                <div className="min-w-0">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-widest opacity-80">
                        Focus next · {focusMeta.label} {focus.score}/100
                    </p>
                    <p className="text-xs font-sans mt-1 leading-relaxed">{focusMeta.tip}</p>
                </div>
                <Link
                    href={focusMeta.href}
                    className="font-mono text-xs font-bold uppercase hover:underline inline-flex items-center gap-1 shrink-0"
                >
                    <span>{focusMeta.cta}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                </Link>
            </div>
        </WidgetShell>
    );
}
