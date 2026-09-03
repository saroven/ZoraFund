import { useState } from 'react';
import AppLayout from '@/Layouts/AppLayout';
import { Head } from '@inertiajs/react';
import FinancialHero from '@/Components/Dashboard/FinancialHero';
import AnalyticsHub from '@/Components/Dashboard/AnalyticsHub';
import AccountsPortfolio from '@/Components/Dashboard/AccountsPortfolio';
import SavingsGoalsWidget from '@/Components/Dashboard/SavingsGoalsWidget';
import CategoryBreakdownWidget from '@/Components/Dashboard/CategoryBreakdownWidget';
import PriorityInsightsWidget from '@/Components/Dashboard/PriorityInsightsWidget';
import TransactionLedgerWidget from '@/Components/Dashboard/TransactionLedgerWidget';
import QuickActionModal, { QuickActionType } from '@/Components/QuickActionModal';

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
    const [quickActionModalOpen, setQuickActionModalOpen] = useState(false);
    const [quickActionType, setQuickActionType] = useState<QuickActionType>('transfer');

    const handleOpenQuickAction = (type: QuickActionType) => {
        setQuickActionType(type);
        setQuickActionModalOpen(true);
    };

    return (
        <AppLayout header="Financial Overview">
            <Head title="Financial Command Center" />

            <div className="space-y-8">
                {/* Priority Financial Intelligence Alerts */}
                {unreadInsights && unreadInsights.length > 0 && (
                    <PriorityInsightsWidget unreadInsights={unreadInsights} />
                )}

                {/* LEVEL 1: Financial Command Hero (Primary Financial Position & Quick Velocity) */}
                <FinancialHero
                    netWorth={netWorth}
                    monthlyTotals={monthlyTotals}
                    onQuickAction={handleOpenQuickAction}
                />

                {/* LEVEL 2: Financial Performance & Analytics Engine */}
                <AnalyticsHub
                    growthTrend={growthTrend}
                    monthlyTrend={monthlyTrend}
                />

                {/* LEVEL 3: Asymmetrical Financial Management Hub */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    {/* Primary Activity Column */}
                    <div className="lg:col-span-7 space-y-8">
                        {/* Transaction Ledger */}
                        <TransactionLedgerWidget recentTransactions={recentTransactions} />

                        {/* Expense Category Analytics */}
                        <CategoryBreakdownWidget categoryBreakdown={categoryBreakdown} />
                    </div>

                    {/* Supporting Intelligence Column */}
                    <div className="lg:col-span-5 space-y-8">
                        {/* Accounts Portfolio */}
                        <AccountsPortfolio accountsSummary={accountsSummary} />

                        {/* Savings Goals Tracker */}
                        <SavingsGoalsWidget goalsSummary={goalsSummary} />
                    </div>
                </div>
            </div>

            {/* Quick Action Modal Triggered from Hero */}
            <QuickActionModal
                isOpen={quickActionModalOpen}
                onClose={() => setQuickActionModalOpen(false)}
                initialTab={quickActionType}
            />
        </AppLayout>
    );
}
