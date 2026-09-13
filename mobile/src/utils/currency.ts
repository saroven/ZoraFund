/**
 * ZoraFund Financial Precision Engine & Money Utilities
 * Provides fixed-precision mathematical operations to eliminate floating point rounding drift.
 */

const DEFAULT_DECIMALS = 2;

/**
 * Converts a floating point or string currency value into integer minor units (e.g. $10.50 -> 1050 cents).
 */
export function toMinorUnits(value: number | string, decimals = DEFAULT_DECIMALS): number {
  const num = typeof value === 'string' ? parseFloat(value.replace(/[^0-9.-]/g, '')) || 0 : value;
  const factor = Math.pow(10, decimals);
  return Math.round(num * factor);
}

/**
 * Converts integer minor units back to a standard floating-point value (e.g. 1050 cents -> 10.50).
 */
export function fromMinorUnits(units: number, decimals = DEFAULT_DECIMALS): number {
  const factor = Math.pow(10, decimals);
  return units / factor;
}

/**
 * Safely adds two monetary amounts without floating-point precision loss.
 */
export function safeAdd(a: number | string, b: number | string, decimals = DEFAULT_DECIMALS): number {
  const minorA = toMinorUnits(a, decimals);
  const minorB = toMinorUnits(b, decimals);
  return fromMinorUnits(minorA + minorB, decimals);
}

/**
 * Safely subtracts amount b from amount a without floating-point precision loss.
 */
export function safeSub(a: number | string, b: number | string, decimals = DEFAULT_DECIMALS): number {
  const minorA = toMinorUnits(a, decimals);
  const minorB = toMinorUnits(b, decimals);
  return fromMinorUnits(minorA - minorB, decimals);
}

/**
 * Formats a monetary value for UI display with currency symbol and localized grouping.
 */
export function formatCurrency(
  amount: number | string,
  currencyCode = 'BDT',
  locale = 'en-US'
): string {
  const numericVal = typeof amount === 'string' ? parseFloat(amount) || 0 : amount;

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericVal);
  } catch {
    const symbol = currencyCode === 'BDT' ? '৳' : '$';
    return `${symbol}${numericVal.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}
