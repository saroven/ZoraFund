import { useCallback, useEffect, useState } from 'react';
import AppLayout from '@/Layouts/AppLayout';
import { Head, router } from '@inertiajs/react';
import { DashboardSkeleton } from '@/Components/Dashboard/WidgetParts';
import FinancialHero from '@/Components/Dashboard/FinancialHero';
import AnalyticsHub from '@/Components/Dashboard/AnalyticsHub';
import HealthScoreWidget from '@/Components/Dashboard/HealthScoreWidget';
import HealthDiagnosticsPanel from '@/Components/Dashboard/HealthDiagnosticsPanel';
import CashflowForecastWidget from '@/Components/Dashboard/CashflowForecastWidget';
import AccountsPortfolio from '@/Components/Dashboard/AccountsPortfolio';
import WealthTargetsWidget from '@/Components/Dashboard/WealthTargetsWidget';
import CategoryBreakdownWidget from '@/Components/Dashboard/CategoryBreakdownWidget';
import PriorityInsightsWidget from '@/Components/Dashboard/PriorityInsightsWidget';
import TransactionLedgerWidget from '@/Components/Dashboard/TransactionLedgerWidget';
import UpcomingRecurringWidget from '@/Components/Dashboard/UpcomingRecurringWidget';
import UpcomingDebtsWidget from '@/Components/Dashboard/UpcomingDebtsWidget';
import QuickActionModal, { QuickActionType } from '@/Components/QuickActionModal';
import { MotionStaggerList, MotionStaggerItem } from '@/Components/Motion/MotionPrimitives';
import type { DashboardPageProps } from '@/types/dashboard';

export default function Dashboard({
    netWorth = 0,
    accountsSummary = [],
    monthlyTotals = { income: 0, expense: 0, net: 0 },
    categoryBreakdown = [],
    recentTransactions = [],
    monthlyTrend = [],
    growthTrend = [],
    goalsSummary = {},
    debtSummary = {},
    recentDebts = [],
    recentGoals = [],
    unreadInsights = [],
    upcomingRecurring = [],
    upcomingDebts = [],
    recurringSummary,
    accounts = [],
    healthScore,
    healthDiagnosticsEnabled = false,
    netWorthBreakdown = [],
    forecast,
}: DashboardPageProps) {
    const [quickActionModalOpen, setQuickActionModalOpen] = useState(false);
    const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
    const [quickActionType, setQuickActionType] = useState<QuickActionType>('transfer');
    const [navPending, setNavPending] = useState(false);

    // Show skeletons while same-page Inertia visits resolve (e.g. quick-action posts)
    useEffect(() => {
        const offStart = router.on('start', (event: any) => {
            try {
                const dest = new URL(event.detail.visit.url, window.location.origin).pathname;
                if (dest === window.location.pathname) setNavPending(true);
            } catch {
                /* ignore malformed urls */
            }
        });
        const offFinish = router.on('finish', () => setNavPending(false));
        return () => {
            offStart();
            offFinish();
        };
    }, []);

    const handleOpenQuickAction = useCallback((type: QuickActionType) => {
        setQuickActionType(type);
        setQuickActionModalOpen(true);
    }, []);

    const handleOpenDiagnostics = useCallback(() => {
        setDiagnosticsOpen(true);
    }, []);

    const handleCloseDiagnostics = useCallback(() => {
        setDiagnosticsOpen(false);
    }, []);

    const handleCloseQuickAction = useCallback(() => {
        setQuickActionModalOpen(false);
    }, []);

    return (
        <AppLayout header="Overview">
            <Head title="Financial Overview" />

            <div className="space-y-8">
                {/* Page Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                    <div>
                        <span className="text-[11px] font-semibold text-slate-600 uppercase tracking-wider block">Overview</span>
                        <h2 className="font-serif text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">Financial Overview</h2>
                    </div>
                </div>

                {navPending ? (
                    <DashboardSkeleton />
                ) : (
                    <>
                        {/* Priority Financial Intelligence Alerts */}
                        {unreadInsights && unreadInsights.length > 0 && (
                            <PriorityInsightsWidget unreadInsights={unreadInsights} />
                        )}

                        {/* LEVEL 1: Financial Command Hero (Primary Financial Position & Quick Velocity) */}
                        <FinancialHero
                            netWorth={netWorth}
                            monthlyTotals={monthlyTotals}
                            breakdown={netWorthBreakdown}
                            onQuickAction={handleOpenQuickAction}
                        />

                        {/* LEVEL 1.5: Financial Health Score */}
                        {healthScore && (
                            <HealthScoreWidget
                                healthScore={healthScore}
                                onViewDiagnostics={handleOpenDiagnostics}
                            />
                        )}

                        {/* LEVEL 2: Financial Performance & Analytics Engine */}
                        <AnalyticsHub
                            growthTrend={growthTrend}
                            monthlyTrend={monthlyTrend}
                        />

                        {/* LEVEL 3: 2D Grid Layout for Pixel-Perfect Height Alignment */}
                        <MotionStaggerList className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                            {/* Top Row: Activity Ledger & Portfolio */}
                            <MotionStaggerItem className="lg:col-span-7 flex flex-col">
                                <TransactionLedgerWidget
                                    recentTransactions={recentTransactions}
                                    onQuickAction={handleOpenQuickAction}
                                />
                            </MotionStaggerItem>
                            <MotionStaggerItem className="lg:col-span-5 flex flex-col">
                                <AccountsPortfolio accountsSummary={accountsSummary} />
                            </MotionStaggerItem>

                            {/* Bottom Row: Category Breakdown & Wealth Targets (Goals / Liabilities) */}
                            <MotionStaggerItem className="lg:col-span-7 flex flex-col">
                                <CategoryBreakdownWidget categoryBreakdown={categoryBreakdown} />
                            </MotionStaggerItem>
                            <MotionStaggerItem className="lg:col-span-5 flex flex-col">
                                <WealthTargetsWidget
                                    goalsSummary={goalsSummary}
                                    debtSummary={debtSummary}
                                    recentDebts={recentDebts}
                                    recentGoals={recentGoals}
                                />
                            </MotionStaggerItem>

                            {/* Third Row: Upcoming Due Commitments & Recurring Velocity */}
                            <MotionStaggerItem className="lg:col-span-12 flex flex-col">
                                <UpcomingRecurringWidget
                                    upcoming={upcomingRecurring}
                                    summary={recurringSummary}
                                    accounts={accounts}
                                />
                            </MotionStaggerItem>

                            {/* Upcoming Debt Payments */}
                            <MotionStaggerItem className="lg:col-span-12 flex flex-col">
                                <UpcomingDebtsWidget upcoming={upcomingDebts} />
                            </MotionStaggerItem>

                            {/* Fourth Row: Cashflow Forecast */}
                            {forecast && (
                                <MotionStaggerItem className="lg:col-span-12 flex flex-col">
                                    <CashflowForecastWidget forecast={forecast} />
                                </MotionStaggerItem>
                            )}
                        </MotionStaggerList>
                    </>
                )}
            </div>

            {/* Quick Action Modal Triggered from Hero */}
            <HealthDiagnosticsPanel
                isOpen={diagnosticsOpen}
                onClose={handleCloseDiagnostics}
                enabled={healthDiagnosticsEnabled}
                hasData={healthScore?.has_data}
            />

            <QuickActionModal
                isOpen={quickActionModalOpen}
                onClose={handleCloseQuickAction}
                initialTab={quickActionType}
            />
        </AppLayout>
    );
}
