import { Head } from '@inertiajs/react';
import { Printer, ShieldCheck } from 'lucide-react';

interface Goal {
    id: string;
    name: string;
    description?: string;
    target_amount: number;
    current_amount: number;
    progress_percentage: number;
    remaining_amount: number;
    target_date?: string;
    days_remaining?: number;
    status: string;
    priority: string;
    is_on_track: boolean;
    is_overdue: boolean;
}

interface Summary {
    total: number;
    active: number;
    completed: number;
    total_target: number;
    total_saved: number;
    overall_progress: number;
}

interface Props {
    goals: Goal[];
    summary: Summary;
    user: {
        name: string;
        email: string;
    };
    exportDate: string;
}

export default function PrintGoalsProgress({ goals = [], summary, user, exportDate }: Props) {
    const formatCurrency = (val: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(val || 0);
    };

    const handlePrint = () => {
        window.print();
    };

    return (
        <div className="min-h-screen bg-white text-slate-900 font-sans p-4 sm:p-8 print:p-0">
            <Head title="Financial Savings & Wealth Goals Progress Report" />

            <style>{`
                @media print {
                    @page { margin: 12mm 15mm; size: A4; }
                    body { font-size: 9.5px !important; color: #000 !important; }
                    .print-title { font-size: 18px !important; }
                    .print-table { font-size: 8.5px !important; }
                    .print-table th, .print-table td { padding: 3px 6px !important; }
                    .print-card { padding: 8px 12px !important; margin-bottom: 8px !important; }
                }
            `}</style>

            {/* Floating Control Bar */}
            <div className="max-w-4xl mx-auto mb-6 print:hidden flex items-center justify-between border-2 border-slate-900 bg-background p-3 font-mono text-xs">
                <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-emerald-800" />
                    <span>Official Financial Goals & Savings Progress Report</span>
                </div>
                <div className="flex items-center gap-3">
                    <button
                        onClick={handlePrint}
                        className="px-3.5 py-1.5 bg-slate-900 text-white font-bold uppercase hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer text-xs"
                    >
                        <Printer className="h-3.5 w-3.5" />
                        <span>Print / Save PDF</span>
                    </button>
                </div>
            </div>

            {/* Printable Document Container */}
            <div className="max-w-4xl mx-auto border-2 border-slate-900 p-6 sm:p-8 print:border-none print:p-0 space-y-5">
                {/* Header */}
                <div className="flex items-start justify-between border-b-2 border-slate-900 pb-4">
                    <div>
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-slate-500 block">ZORAFUND PERSONAL WEALTH SYSTEM</span>
                        <h1 className="font-serif text-2xl print-title font-bold text-slate-900 tracking-tight">Wealth & Savings Goals Trajectory</h1>
                        <p className="text-[10px] font-mono text-slate-500 mt-0.5">Generated: {exportDate} • Active Savings Goals: {summary?.active || 0}</p>
                    </div>
                    <div className="text-right font-mono text-[10px]">
                        <span className="font-bold text-slate-900 block font-serif text-base">GOALS AUDIT</span>
                        <span className="text-slate-600 block">Account Holder: {user.name}</span>
                        <span className="text-slate-500 block">{user.email}</span>
                    </div>
                </div>

                {/* Hero Summary Card */}
                <div className="bg-background border border-slate-900 p-3 print-card space-y-2 font-mono">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">SAVINGS & CAPITAL ACCUMULATION SUMMARY</span>
                    <div className="grid grid-cols-4 gap-2 text-[10px] pt-1">
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Total Target Capital</span>
                            <span className="font-bold text-slate-900 tabular-nums text-xs block">
                                {formatCurrency(summary?.total_target || 0)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Current Saved Amount</span>
                            <span className="font-bold text-emerald-800 tabular-nums text-xs block">
                                {formatCurrency(summary?.total_saved || 0)}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Remaining Target</span>
                            <span className="font-bold text-slate-900 tabular-nums text-xs block">
                                {formatCurrency((summary?.total_target || 0) - (summary?.total_saved || 0))}
                            </span>
                        </div>
                        <div>
                            <span className="text-slate-500 uppercase block text-[9px]">Average Goal Progress</span>
                            <span className="font-bold text-slate-900 tabular-nums text-xs block">
                                {Math.round(summary?.overall_progress || 0)}%
                            </span>
                        </div>
                    </div>
                </div>

                {/* Goals Data Table */}
                <div className="space-y-2 font-mono text-xs">
                    <h3 className="font-serif text-sm font-bold text-slate-900 uppercase border-b border-slate-900 pb-1">
                        Active Financial Goal Trajectory
                    </h3>
                    <table className="w-full text-left border border-slate-300 print-table">
                        <thead className="bg-background border-b border-slate-300 font-bold uppercase text-[9px]">
                            <tr>
                                <th className="p-2">Goal Name</th>
                                <th className="p-2">Priority</th>
                                <th className="p-2">Target Date</th>
                                <th className="p-2 text-right">Target Amount</th>
                                <th className="p-2 text-right">Current Saved</th>
                                <th className="p-2 text-right">Remaining</th>
                                <th className="p-2 text-right">% Complete</th>
                                <th className="p-2 text-center">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200 text-[10px]">
                            {goals.map((goal) => (
                                <tr key={goal.id}>
                                    <td className="p-2">
                                        <strong className="block font-serif text-slate-900 text-xs">{goal.name}</strong>
                                        {goal.description && <span className="text-[9px] text-slate-500 block truncate max-w-[140px]">{goal.description}</span>}
                                    </td>
                                    <td className="p-2 uppercase font-bold text-[9px] text-slate-700">{goal.priority}</td>
                                    <td className="p-2 tabular-nums">{goal.target_date ? new Date(goal.target_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'No Target Date'}</td>
                                    <td className="p-2 text-right tabular-nums">{formatCurrency(goal.target_amount)}</td>
                                    <td className="p-2 text-right font-bold text-emerald-800 tabular-nums">{formatCurrency(goal.current_amount)}</td>
                                    <td className="p-2 text-right tabular-nums">{formatCurrency(goal.remaining_amount)}</td>
                                    <td className="p-2 text-right font-bold tabular-nums">{goal.progress_percentage}%</td>
                                    <td className="p-2 text-center uppercase font-bold text-[9px]">
                                        <span className={`px-1.5 py-0.5 rounded border ${
                                            goal.status === 'completed' ? 'border-emerald-800 bg-emerald-50 text-emerald-800' :
                                            goal.is_overdue ? 'border-rose-800 bg-rose-50 text-rose-800' :
                                            goal.is_on_track ? 'border-blue-800 bg-blue-50 text-blue-800' :
                                            'border-slate-300 bg-slate-100 text-slate-600'
                                        }`}>
                                            {goal.status === 'completed' ? 'Completed' : goal.is_overdue ? 'Overdue' : goal.is_on_track ? 'On Track' : 'Lagging'}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Footer Assurance */}
                <div className="pt-4 border-t border-slate-200 text-center font-mono text-[9px] text-slate-500">
                    This document represents an official financial goals trajectory snapshot generated directly from the Personal Wealth System.
                </div>
            </div>
        </div>
    );
}
