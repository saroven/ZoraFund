/**
 * ZoraFund Financial Precision Engine & Money Utilities
 * Provides fixed-precision mathematical operations to eliminate floating point rounding drift.
 */

const DEFAULT_DECIMALS = 2;

/**
 * Parses a currency string into a number, safely handling both standard English
 * ("1,234.56") and European ("1.234,56" or "1234,56") decimal/grouping separators.
 */
export function parseCurrencyString(value: string): number {
  let cleaned = value.trim();
  if (!cleaned) return 0;

  if (cleaned.includes(',') && cleaned.includes('.')) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      // European: 1.234,56 -> 1234.56
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // Standard: 1,234.56 -> 1234.56
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (cleaned.includes(',')) {
    // Single separator comma: "1234,56" or "1,234"
    // If comma is followed by 1 or 2 digits at end of string, treat as decimal
    if (/,\d{1,2}$/.test(cleaned)) {
      cleaned = cleaned.replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  }

  const num = parseFloat(cleaned.replace(/[^0-9.-]/g, ''));
  return isNaN(num) ? 0 : num;
}

/**
 * Converts a floating point or string currency value into integer minor units (e.g. $10.50 -> 1050 cents).
 */
export function toMinorUnits(value: number | string, decimals = DEFAULT_DECIMALS): number {
  const num = typeof value === 'string' ? parseCurrencyString(value) : value;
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
 * Resolves the currency symbol (e.g. $, €, £, ৳) for a given currency code.
 */
export function getCurrencySymbol(currencyCode = 'BDT', locale = 'en-US'): string {
  const code = currencyCode.toUpperCase();
  switch (code) {
    case 'BDT': return '৳';
    case 'USD': return '$';
    case 'EUR': return '€';
    case 'GBP': return '£';
    case 'INR': return '₹';
    case 'JPY': return '¥';
  }

  try {
    const parts = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
    }).formatToParts(0);
    const symbolPart = parts.find((p) => p.type === 'currency');
    if (symbolPart?.value) return symbolPart.value;
  } catch {
    // fallback below
  }

  return currencyCode;
}

/**
 * Formats a monetary value for UI display with currency symbol and localized grouping.
 */
export function formatCurrency(
  amount: number | string,
  currencyCode = 'BDT',
  locale = 'en-US'
): string {
  const numericVal = typeof amount === 'string' ? parseCurrencyString(amount) : amount;

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numericVal);
  } catch {
    const symbol = getCurrencySymbol(currencyCode, locale);
    return `${symbol}${numericVal.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
}
