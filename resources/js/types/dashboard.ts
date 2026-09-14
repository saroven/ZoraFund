/**
 * Shared contracts for the user dashboard (Dashboard page + widgets).
 * These mirror the payloads built by DashboardController and its services.
 * Widgets must tolerate partial data — the backend may omit sections —
 * so collection props are optional at the boundary and defaulted at render.
 */

export interface AccountSummaryItem {
    type: string | null;
    count: number;
    total_balance: number;
}

export interface NetWorthBreakdownItem {
    type: string;
    count: number;
    total_balance: number;
}

export interface MonthlyTotals {
    income: number;
    expense: number;
    net: number;
}

export interface CategoryBreakdownItem {
    category_id: string | null;
    category_name: string | null;
    total: number;
    category_color?: string | null;
}

export interface LedgerTransaction {
    id: string;
    description?: string | null;
    payee?: string | null;
    transaction_date: string;
    type: string;
    amount: number;
    account?: { name: string } | null;
    category?: { name: string; color?: string | null } | null;
}

export interface MonthlyTrendPoint {
    month: string;
    income: number;
    expense: number;
    net: number;
}

export interface GrowthTrendPoint {
    snapshot_date: string;
    total_net_worth: number;
    total_income: number;
    total_expense: number;
}

export interface DebtSummary {
    total_liabilities?: number;
    monthly_minimums?: number;
    active_debts?: number;
    weighted_apr?: number;
}

export interface GoalsSummary {
    total_saved?: number;
    total_target?: number;
    overall_progress?: number;
    active?: number;
}

export interface RecentDebt {
    id: string;
    name: string;
    lender_name?: string | null;
    type?: string | null;
    current_balance?: number;
    interest_rate?: number | null;
    payoff_percentage?: number | null;
}

export interface UpcomingDebtItem {
    id: string;
    name: string;
    type?: string | null;
    minimum_payment?: number | null;
    next_payment_date?: string | null;
    is_overdue?: boolean;
    days_until_due?: number | null;
}

export interface RecentGoal {
    id: string;
    title?: string | null;
    name?: string | null;
    progress_percentage?: number | null;
    remaining_amount?: number | null;
    is_overdue?: boolean;
    days_remaining?: number | null;
    target_date?: string | null;
}

export type InsightSeverity = 'critical' | 'warning' | 'info' | (string & {});

export interface DashboardInsight {
    id: string;
    title: string;
    description: string;
    severity: InsightSeverity;
    is_actionable?: boolean;
    action_url?: string;
}

export interface HealthSubScore {
    value: number;
    score: number;
    label: string;
}

export type HealthFactorKey = 'savings_rate' | 'emergency_fund' | 'debt_to_income' | 'goal_progress';

export type HealthScoreGrade = 'excellent' | 'good' | 'fair' | 'critical' | 'unrated' | (string & {});

export interface HealthScoreData {
    composite: number;
    grade: HealthScoreGrade;
    has_data?: boolean;
    delta?: {
        points: number;
        direction: 'up' | 'down' | 'same';
    };
    history?: Array<{
        date: string;
        score: number;
        grade: string;
    }>;
    subs?: Partial<Record<HealthFactorKey, HealthSubScore>>;
}

export interface ForecastSeriesPoint {
    month: string;
    income: number;
    expense: number;
    net: number;
    projected_balance: number | null;
    is_projected: boolean;
}

export interface ForecastSummary {
    avg_monthly_income: number;
    avg_monthly_expense: number;
    recurring_income: number;
    recurring_expense: number;
    current_net_worth: number;
    projected_net_worth: number;
    deficit_warning: string | null;
}

export interface ForecastData {
    series: ForecastSeriesPoint[];
    summary: ForecastSummary;
}

export interface SettleAccountOption {
    id: string;
    name: string;
    type: string;
}

export interface SettleRecurringItem {
    id: string;
    name: string;
    type: 'expense' | 'income' | 'transfer';
    amount: number;
    frequency: string;
    next_due_date: string;
    account_id?: string | null;
    to_account_id?: string | null;
    category?: { id: string; name: string; color?: string | null } | null;
}

export interface RecurringItem extends SettleRecurringItem {
    days_until_due: number;
    is_overdue: boolean;
    is_due_soon: boolean;
    account?: { id: string; name: string; type: string };
    to_account?: { id: string; name: string; type: string } | null;
}

export interface RecurringSummary {
    active_count: number;
    overdue_count: number;
    due_soon_count: number;
    monthly_inflow: number;
    monthly_outflow: number;
    net_monthly: number;
}

export interface DashboardPageProps {
    netWorth?: number;
    accountsSummary?: AccountSummaryItem[];
    monthlyTotals?: MonthlyTotals;
    categoryBreakdown?: CategoryBreakdownItem[];
    recentTransactions?: LedgerTransaction[];
    monthlyTrend?: MonthlyTrendPoint[];
    growthTrend?: GrowthTrendPoint[];
    goalsSummary?: GoalsSummary;
    debtSummary?: DebtSummary;
    recentDebts?: RecentDebt[];
    recentGoals?: RecentGoal[];
    unreadInsights?: DashboardInsight[];
    upcomingRecurring?: RecurringItem[];
    upcomingDebts?: UpcomingDebtItem[];
    recurringSummary?: RecurringSummary;
    accounts?: SettleAccountOption[];
    healthScore?: HealthScoreData;
    healthDiagnosticsEnabled?: boolean;
    netWorthBreakdown?: NetWorthBreakdownItem[];
    forecast?: ForecastData;
}
