export function formatCurrency(amount: number, currency = 'BDT'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;

  const symbols: Record<string, string> = {
    BDT: '৳',
    USD: '$',
    EUR: '€',
    GBP: '£',
    INR: '₹',
  };

  const symbol = symbols[currency.toUpperCase()] || currency + ' ';
  const formattedNumber = Math.abs(safeAmount).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const sign = safeAmount < 0 ? '-' : '';
  return `${sign}${symbol}${formattedNumber}`;
}
