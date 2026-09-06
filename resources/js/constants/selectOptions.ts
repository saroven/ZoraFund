import { formatCurrency } from '@/lib/formatters';

export interface SelectOption<T = string> {
    value: T;
    label: string;
    disabled?: boolean;
}

/**
 * Account Type Select Options
 */
export const ACCOUNT_TYPE_OPTIONS: SelectOption[] = [
    { value: 'bank', label: 'Bank Account' },
    { value: 'wallet', label: 'Digital Wallet (MFS)' },
    { value: 'cash', label: 'Physical Cash' },
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'investment', label: 'Investment Account' },
    { value: 'other', label: 'Other' },
];

/**
 * Asset types that use symbol-keyed tax-lot grouping.
 */
export const GROUPABLE_INVESTMENT_TYPES = ['stock', 'crypto', 'mutual_fund', 'bond'];

/**
 * Liquid account types eligible for balance deductions/refunds.
 */
export const LIQUID_ACCOUNT_TYPES = ['bank', 'wallet', 'cash'];

/**
 * Investment Asset Category Select Options
 */
export const INVESTMENT_TYPE_OPTIONS: SelectOption[] = [
    { value: 'stock', label: 'Stock / Equity' },
    { value: 'fdr', label: 'Fixed Deposit (FDR/DPS)' },
    { value: 'mutual_fund', label: 'Mutual Fund' },
    { value: 'real_estate', label: 'Real Estate' },
    { value: 'crypto', label: 'Cryptocurrency' },
    { value: 'commodity', label: 'Commodity (Gold/Silver)' },
    { value: 'bond', label: 'Bond / Treasury' },
    { value: 'other', label: 'Other Asset' },
];

/**
 * Transaction Type Select Options
 */
export const TRANSACTION_TYPE_OPTIONS: SelectOption[] = [
    { value: 'debit', label: 'Expense (Debit)' },
    { value: 'credit', label: 'Income (Credit)' },
    { value: 'transfer', label: 'Account Transfer' },
];

/**
 * Category Type Select Options
 */
export const CATEGORY_TYPE_OPTIONS: SelectOption[] = [
    { value: 'expense', label: 'Expense' },
    { value: 'income', label: 'Income' },
    { value: 'transfer', label: 'Transfer' },
];

/**
 * Debt / Liability Type Select Options
 */
export const DEBT_TYPE_OPTIONS: SelectOption[] = [
    { value: 'credit_card', label: 'Credit Card' },
    { value: 'personal_loan', label: 'Personal Loan' },
    { value: 'mortgage', label: 'Mortgage' },
    { value: 'car_loan', label: 'Car Loan' },
    { value: 'student_loan', label: 'Student Loan' },
    { value: 'other', label: 'Other Liability' },
];

/**
 * Debt Status Select Options
 */
export const DEBT_STATUS_OPTIONS: SelectOption[] = [
    { value: 'active', label: 'Active Liability' },
    { value: 'paid_off', label: 'Paid Off' },
    { value: 'paused', label: 'Paused' },
];

/**
 * Goal Status Select Options
 */
export const GOAL_STATUS_OPTIONS: SelectOption[] = [
    { value: 'active', label: 'Active Goal' },
    { value: 'completed', label: 'Completed' },
    { value: 'paused', label: 'Paused' },
    { value: 'cancelled', label: 'Cancelled' },
];

/**
 * Recurring Schedule Frequency Select Options
 */
export const RECURRING_FREQUENCY_OPTIONS: SelectOption[] = [
    { value: 'monthly', label: 'Monthly' },
    { value: 'weekly', label: 'Weekly' },
    { value: 'daily', label: 'Daily' },
    { value: 'fortnightly', label: 'Fortnightly' },
    { value: 'quarterly', label: 'Quarterly' },
    { value: 'yearly', label: 'Yearly' },
];

/**
 * Helper to build standard dropdown options array for Accounts with a placeholder item.
 */
export function getAccountSelectOptions(
    accounts: Array<{ id: string; name: string; type?: string; balance?: number | string }> = [],
    placeholder: string = 'Select Account',
    showBalance: boolean = false
): SelectOption[] {
    const list = Array.isArray(accounts) ? accounts : [];
    return [
        { value: '', label: placeholder },
        ...list.map((acc) => {
            let label = acc.name;
            if (showBalance && acc.balance !== undefined) {
                label = `${acc.name} (${formatCurrency(acc.balance)})`;
            }
            return { value: acc.id, label };
        }),
    ];
}

/**
 * Helper to build standard dropdown options array for Categories with optional type filtering and placeholder item.
 */
export function getCategorySelectOptions(
    categories: Array<{ id: string; name: string; type?: string }> = [],
    filterType?: string,
    placeholder: string = 'Select Category'
): SelectOption[] {
    const list = Array.isArray(categories) ? categories : [];
    const filtered = filterType
        ? list.filter((c) => {
              if (filterType === 'debit' || filterType === 'expense') return c.type === 'expense' || c.type === 'debit';
              if (filterType === 'credit' || filterType === 'income') return c.type === 'income' || c.type === 'credit';
              if (filterType === 'transfer') return c.type === 'transfer';
              return true;
          })
        : list;

    return [
        { value: '', label: placeholder },
        ...filtered.map((cat) => ({
            value: cat.id,
            label: cat.name,
        })),
    ];
}
