export interface MonthlySpendingDelta {
  currentMonthSpent: number;
  previousMonthSpent: number;
  deltaAmount: number;
  deltaPercent: number | null;
  direction: 'up' | 'down' | 'flat';
}

interface TransactionLike {
  type?: string | null;
  amount?: number | string | null;
  transaction_date?: string | null;
}

function monthPrefix(date: Date, monthOffset = 0): string {
  const d = new Date(date.getFullYear(), date.getMonth() + monthOffset, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function computeMonthlySpendingDelta(
  transactions: TransactionLike[],
  now: Date = new Date()
): MonthlySpendingDelta {
  const curPrefix = monthPrefix(now, 0);
  const prevPrefix = monthPrefix(now, -1);

  let currentMonthSpent = 0;
  let previousMonthSpent = 0;

  for (const tx of transactions) {
    const kind = tx.type;
    if (kind !== 'debit' && kind !== 'expense') continue;
    const dateStr = typeof tx.transaction_date === 'string' ? tx.transaction_date : '';
    const amt = Number(tx.amount ?? 0);
    if (!Number.isFinite(amt) || amt <= 0) continue;

    if (dateStr.startsWith(curPrefix)) {
      currentMonthSpent += amt;
    } else if (dateStr.startsWith(prevPrefix)) {
      previousMonthSpent += amt;
    }
  }

  const deltaAmount = currentMonthSpent - previousMonthSpent;
  let deltaPercent: number | null = null;
  if (previousMonthSpent > 0) {
    deltaPercent = Math.round((deltaAmount / previousMonthSpent) * 100);
  }

  const direction: 'up' | 'down' | 'flat' =
    deltaAmount > 0 ? 'up' : deltaAmount < 0 ? 'down' : 'flat';

  return {
    currentMonthSpent,
    previousMonthSpent,
    deltaAmount,
    deltaPercent,
    direction,
  };
}
