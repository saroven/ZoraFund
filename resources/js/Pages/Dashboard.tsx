import AppLayout from '@/Layouts/AppLayout';
import StatCard from '@/Components/StatCard';
import { Head, Link } from '@inertiajs/react';
import {
    Wallet,
    TrendingUp,
    TrendingDown,
    Activity,
    ArrowUpRight,
    ArrowDownLeft,
    Clock,
    Plus,
    Target
} from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
} from 'recharts';

interface Props {
    netWorth: number;
    accountsSummary: any[];
    monthlyTotals: {
        income: number;
        expense: number;
        net: number;
    };
    categoryBreakdown: any[];
    recentTransactions: any[];
    monthlyTrend: any[];
    growthTrend: any[];
    goalsSummary: any;
    unreadInsights: any[];
}

const COLORS = ['#0ea5e9', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export default function Dashboard({
    netWorth,
    accountsSummary,
    monthlyTotals,
    categoryBreakdown,
    recentTransactions,
    monthlyTrend,
    growthTrend,
    goalsSummary,
    unreadInsights,
}: Props) {
    const formatCurrency = (value: number) => {
        return new Intl.NumberFormat('en-BD', {
            style: 'currency',
            currency: 'BDT',
            maximumFractionDigits: 0,
        }).format(value);
    };

    return (
        <AppLayout header="Dashboard">
            <Head title="Dashboard" />

            {/* Insight Alerts */}
            {unreadInsights.length > 0 && (
                <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider">Priority Insights</h3>
                        <Link href={route('insights.index')} className="text-xs font-bold text-primary hover:underline">
                            View All ({unreadInsights.length})
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {unreadInsights.slice(0, 2).map((insight) => (
                            <div 
                                key={insight.id} 
                                className={`rounded-2xl p-5 border shadow-sm flex items-start gap-4 transition-all hover:shadow-md ${
                                    insight.severity === 'critical' ? 'bg-red-50/50 border-red-100' : 
                                    insight.severity === 'warning' ? 'bg-amber-50/50 border-amber-100' : 'bg-white border-slate-100'
                                }`}
                            >
                                <div className={`p-2.5 rounded-xl ${
                                    insight.severity === 'critical' ? 'bg-red-100 text-red-600' : 
                                    insight.severity === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-primary/10 text-primary'
                                }`}>
                                    <Activity className="h-5 w-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-bold text-slate-900 truncate">{insight.title}</h4>
                                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">{insight.description}</p>
                                    <div className="mt-3 flex items-center justify-between">
                                        <Link 
                                            href={insight.is_actionable ? insight.action_url : route('insights.index')} 
                                            className="text-[11px] font-bold text-primary hover:underline flex items-center gap-1"
                                        >
                                            {insight.is_actionable ? 'Take Action' : 'View Details'}
                                            <ArrowUpRight className="h-3 w-3" />
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Net Worth"
                    value={formatCurrency(netWorth)}
                    icon={Wallet}
                    trend={{ value: 12.5, label: 'vs last month', isPositive: true }}
                />
                <StatCard
                    title="Monthly Income"
                    value={formatCurrency(monthlyTotals.income)}
                    icon={TrendingUp}
                    color="secondary"
                    trend={{ value: 8.2, label: 'vs last month', isPositive: true }}
                />
                <StatCard
                    title="Monthly Expenses"
                    value={formatCurrency(monthlyTotals.expense)}
                    icon={TrendingDown}
                    color="danger"
                    trend={{ value: 4.1, label: 'vs last month', isPositive: false }}
                />
                <StatCard
                    title="Savings Progress"
                    value={`${Math.round(goalsSummary.overall_progress)}%`}
                    icon={Target}
                    description={`${goalsSummary.active} active goals`}
                />
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Growth Chart */}
                <div className="lg:col-span-2 card p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="font-bold text-slate-900">Wealth Growth</h3>
                        <div className="flex gap-2">
                            <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                <div className="h-2 w-2 rounded-full bg-primary" /> Net Worth
                            </span>
                        </div>
                    </div>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={growthTrend}>
                                <defs>
                                    <linearGradient id="colorNetWorth" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.1}/>
                                        <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                <XAxis
                                    dataKey="snapshot_date"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12, fill: '#64748b' }}
                                    tickFormatter={(str) => new Date(str).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                />
                                <YAxis hide />
                                <Tooltip
                                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                    formatter={(value: number) => [formatCurrency(value), 'Net Worth']}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="total_net_worth"
                                    stroke="#0ea5e9"
                                    strokeWidth={3}
                                    fillOpacity={1}
                                    fill="url(#colorNetWorth)"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Category Breakdown */}
                <div className="card p-6">
                    <h3 className="font-bold text-slate-900 mb-6">Expense Breakdown</h3>
                    <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={categoryBreakdown}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="total"
                                >
                                    {categoryBreakdown.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.category_color || COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="mt-6 space-y-3">
                        {categoryBreakdown.slice(0, 4).map((category, index) => (
                            <div key={category.category_id} className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <div
                                        className="h-2 w-2 rounded-full"
                                        style={{ backgroundColor: category.category_color || COLORS[index % COLORS.length] }}
                                    />
                                    <span className="text-sm font-medium text-slate-600">{category.category_name}</span>
                                </div>
                                <span className="text-sm font-bold text-slate-900">{formatCurrency(category.total)}</span>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Recent Transactions */}
                <div className="lg:col-span-2 card">
                    <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                        <h3 className="font-bold text-slate-900">Recent Transactions</h3>
                        <Link href={route('transactions.index')} className="text-sm font-semibold text-primary hover:underline">
                            View All
                        </Link>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-slate-50 border-b border-slate-200">
                                <tr>
                                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Description</th>
                                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Category</th>
                                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Date</th>
                                    <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase text-right">Amount</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {recentTransactions.map((tx) => (
                                    <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4">
                                            <p className="text-sm font-semibold text-slate-900">{tx.description || tx.payee}</p>
                                            <p className="text-xs text-slate-500">{tx.account.name}</p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                                                style={{ backgroundColor: `${tx.category?.color || '#64748b'}15`, color: tx.category?.color || '#64748b' }}
                                            >
                                                {tx.category?.name || 'Uncategorized'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-500">
                                            {new Date(tx.transaction_date).toLocaleDateString()}
                                        </td>
                                        <td className={`px-6 py-4 text-sm font-bold text-right ${tx.type === 'credit' ? 'text-secondary' : 'text-slate-900'}`}>
                                            {tx.type === 'credit' ? '+' : '-'}{formatCurrency(tx.amount)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Account Balances */}
                <div className="card">
                    <div className="p-6 border-b border-slate-200 flex items-center justify-between">
                        <h3 className="font-bold text-slate-900">My Accounts</h3>
                        <Link href={route('accounts.index')}>
                            <Plus className="h-5 w-5 text-slate-400 hover:text-slate-900" />
                        </Link>
                    </div>
                    <div className="p-6 space-y-6">
                        {accountsSummary.map((summary) => (
                            <div key={summary.type} className="space-y-4">
                                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">{summary.type}s</h4>
                                <div className="space-y-4">
                                    {/* Note: In a real app we'd fetch individual accounts, here we show by type for demo */}
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-xl">
                                                {summary.type === 'bank' ? '🏦' : summary.type === 'wallet' ? '📱' : '💵'}
                                            </div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-900">{summary.count} {summary.type}{summary.count > 1 ? 's' : ''}</p>
                                                <p className="text-xs text-slate-500">Active</p>
                                            </div>
                                        </div>
                                        <p className="text-sm font-bold text-slate-900">{formatCurrency(summary.total_balance)}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
