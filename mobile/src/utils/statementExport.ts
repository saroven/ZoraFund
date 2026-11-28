import { Share } from 'react-native';

export interface MonthlyStatementInput {
  monthLabel: string;
  currency: string;
  income: number;
  expense: number;
  netWorth?: number;
  topCategories?: Array<{ name: string; amount: number }>;
}

export function buildMonthlyStatementText(input: MonthlyStatementInput): string {
  const { monthLabel, currency, income, expense, netWorth, topCategories = [] } = input;
  const net = income - expense;
  const fmt = (v: number) => `${currency} ${v.toLocaleString()}`;

  const lines: string[] = [
    `ZoraFund Monthly Statement — ${monthLabel}`,
    '----------------------------------------',
    `Money In:  ${fmt(income)}`,
    `Money Out: ${fmt(expense)}`,
    `Net Flow:  ${net >= 0 ? '+' : ''}${fmt(net)}`,
  ];

  if (typeof netWorth === 'number') {
    lines.push(`Net Worth: ${fmt(netWorth)}`);
  }

  if (topCategories.length > 0) {
    lines.push('', 'Top Spending Categories:');
    for (const cat of topCategories.slice(0, 5)) {
      lines.push(`• ${cat.name}: ${fmt(cat.amount)}`);
    }
  }

  return lines.join('\n');
}

export async function shareMonthlyStatement(input: MonthlyStatementInput): Promise<void> {
  const message = buildMonthlyStatementText(input);
  await Share.share({
    title: `ZoraFund Statement — ${input.monthLabel}`,
    message,
  });
}
