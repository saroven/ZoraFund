import { useQuery } from '@tanstack/react-query';
import { api } from '../client';

export interface FinancialPositionData {
  as_of_date: string;
  net_worth: number;
  total_assets: number;
  total_liabilities: number;
  asset_breakdown: {
    liquid: {
      total: number;
      accounts: Array<{ id: string; name: string; type: string; balance: number; currency: string }>;
    };
    savings_investments: {
      total: number;
      accounts: Array<{ id: string; name: string; type: string; balance: number; currency: string }>;
    };
    credit_cards: {
      total: number;
      accounts: Array<{ id: string; name: string; type: string; balance: number; currency: string }>;
    };
  };
  liability_breakdown: {
    summary: {
      total_liabilities: number;
      active_count: number;
      monthly_payment_total: number;
    };
    debts: Array<{ id: string; name: string; current_balance: number; interest_rate: number; lender_name: string; currency?: string }>;
  };
  monthly_totals: {
    income: number;
    expense: number;
    net: number;
  };
}

export interface TaxValuationData {
  tax_year: string;
  period_start: string;
  period_end: string;
  gross_income: number;
  total_expenses: number;
  net_savings: number;
  total_assets: number;
  total_liabilities: number;
  net_wealth: number;
  liquid_accounts: Array<{ id: string; name: string; type: string; balance: number; currency?: string }>;
  liabilities: Array<{ id: string; name: string; current_balance: number; lender_name: string; currency?: string }>;
}

export function useFinancialPosition() {
  return useQuery<FinancialPositionData>({
    queryKey: ['reports', 'financial-position'],
    queryFn: async () => {
      const res = await api.getFinancialPosition<FinancialPositionData>();
      return res.data;
    },
  });
}

export function useTaxValuation(taxYear?: string) {
  return useQuery<TaxValuationData>({
    queryKey: ['reports', 'tax-valuation', taxYear],
    queryFn: async () => {
      const res = await api.getTaxValuation<TaxValuationData>(taxYear);
      return res.data;
    },
  });
}
